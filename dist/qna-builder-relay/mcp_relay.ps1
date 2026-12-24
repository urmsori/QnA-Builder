param(
    [string]$Mcp = (Join-Path $PSScriptRoot 'mcp.json'),
    [string]$Config = (Join-Path $PSScriptRoot 'mcp_relay.json')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http

$Mcp = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Mcp)
$Config = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Config)

# https 주소에 TLS 1.2로 연결
try {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor [System.Net.SecurityProtocolType]::Tls12
} catch { }

$utf8NoBom = New-Object System.Text.UTF8Encoding $false

# ---------------------------------------------------------------- JSON 읽기

# mcp.json 형식: // 주석, /* */ 주석, 끝 쉼표를 걷어 냄
function Remove-JsonExtra([string]$text) {
    $sb = New-Object System.Text.StringBuilder
    $n = $text.Length
    $i = 0
    $inString = $false
    while ($i -lt $n) {
        $c = $text[$i]
        if ($inString) {
            [void]$sb.Append($c)
            if ($c -eq '\' -and ($i + 1) -lt $n) {
                [void]$sb.Append($text[$i + 1])
                $i += 2
                continue
            }
            if ($c -eq '"') { $inString = $false }
            $i++
            continue
        }
        if ($c -eq '"') {
            $inString = $true
            [void]$sb.Append($c)
            $i++
            continue
        }
        if ($c -eq '/' -and ($i + 1) -lt $n -and $text[$i + 1] -eq '/') {
            while ($i -lt $n -and $text[$i] -ne "`n") { $i++ }
            continue
        }
        if ($c -eq '/' -and ($i + 1) -lt $n -and $text[$i + 1] -eq '*') {
            $i += 2
            while ($i -lt $n -and -not ($text[$i] -eq '*' -and ($i + 1) -lt $n -and $text[$i + 1] -eq '/')) { $i++ }
            $i += 2
            continue
        }
        [void]$sb.Append($c)
        $i++
    }

    $text = $sb.ToString()
    $sb = New-Object System.Text.StringBuilder
    $n = $text.Length
    $i = 0
    $inString = $false
    while ($i -lt $n) {
        $c = $text[$i]
        if ($inString) {
            [void]$sb.Append($c)
            if ($c -eq '\' -and ($i + 1) -lt $n) {
                [void]$sb.Append($text[$i + 1])
                $i += 2
                continue
            }
            if ($c -eq '"') { $inString = $false }
            $i++
            continue
        }
        if ($c -eq '"') {
            $inString = $true
            [void]$sb.Append($c)
            $i++
            continue
        }
        if ($c -eq ',') {
            $j = $i + 1
            while ($j -lt $n -and [char]::IsWhiteSpace($text[$j])) { $j++ }
            if ($j -lt $n -and ($text[$j] -eq '}' -or $text[$j] -eq ']')) {
                $i++
                continue
            }
        }
        [void]$sb.Append($c)
        $i++
    }
    return $sb.ToString()
}

function Read-JsonFile([string]$path) {
    if (-not [System.IO.File]::Exists($path)) { return $null }
    $text = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    $text = Remove-JsonExtra $text
    if ($text.Trim().Length -eq 0) { return $null }
    return (ConvertFrom-Json -InputObject $text)
}

function Test-JsonObject($value) {
    return ($null -ne $value -and $value -is [System.Management.Automation.PSCustomObject])
}

function Get-JsonProperty($object, [string]$name) {
    if (-not (Test-JsonObject $object)) { return $null }
    foreach ($p in $object.PSObject.Properties) {
        if ([string]::Equals($p.Name, $name, [System.StringComparison]::Ordinal)) { return $p.Value }
    }
    return $null
}

# ---------------------------------------------------------------- JSON 쓰기

function ConvertTo-JsonString([string]$text) {
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append('"')
    foreach ($c in $text.ToCharArray()) {
        $code = [int]$c
        if ($c -eq '"') { [void]$sb.Append('\"') }
        elseif ($c -eq '\') { [void]$sb.Append('\\') }
        elseif ($code -eq 8) { [void]$sb.Append('\b') }
        elseif ($code -eq 9) { [void]$sb.Append('\t') }
        elseif ($code -eq 10) { [void]$sb.Append('\n') }
        elseif ($code -eq 12) { [void]$sb.Append('\f') }
        elseif ($code -eq 13) { [void]$sb.Append('\r') }
        elseif ($code -lt 32) { [void]$sb.Append('\u' + $code.ToString('x4')) }
        else { [void]$sb.Append($c) }
    }
    [void]$sb.Append('"')
    return $sb.ToString()
}

function ConvertTo-JsonText($value, [string]$pad) {
    $nl = [System.Environment]::NewLine
    if ($null -eq $value) { return 'null' }
    if ($value -is [string]) { return (ConvertTo-JsonString $value) }
    if ($value -is [bool]) { if ($value) { return 'true' } else { return 'false' } }
    if ($value -is [int] -or $value -is [long] -or $value -is [double] -or $value -is [decimal] -or $value -is [single]) {
        return [string]::Format([System.Globalization.CultureInfo]::InvariantCulture, '{0}', $value)
    }
    $inner = $pad + '  '
    $parts = New-Object 'System.Collections.Generic.List[string]'
    if ($value -is [System.Collections.IDictionary]) {
        foreach ($key in $value.Keys) {
            $parts.Add($inner + (ConvertTo-JsonString ([string]$key)) + ': ' + (ConvertTo-JsonText $value[$key] $inner))
        }
        if ($parts.Count -eq 0) { return '{}' }
        return '{' + $nl + ($parts -join (',' + $nl)) + $nl + $pad + '}'
    }
    if ($value -is [System.Collections.IEnumerable]) {
        foreach ($item in $value) {
            $parts.Add($inner + (ConvertTo-JsonText $item $inner))
        }
        if ($parts.Count -eq 0) { return '[]' }
        return '[' + $nl + ($parts -join (',' + $nl)) + $nl + $pad + ']'
    }
    if (Test-JsonObject $value) {
        foreach ($p in $value.PSObject.Properties) {
            $parts.Add($inner + (ConvertTo-JsonString $p.Name) + ': ' + (ConvertTo-JsonText $p.Value $inner))
        }
        if ($parts.Count -eq 0) { return '{}' }
        return '{' + $nl + ($parts -join (',' + $nl)) + $nl + $pad + '}'
    }
    return (ConvertTo-JsonString ([string]$value))
}

function Write-JsonFile([string]$path, $value) {
    $text = (ConvertTo-JsonText $value '') + [System.Environment]::NewLine
    [System.IO.File]::WriteAllText($path, $text, $utf8NoBom)
}

# ---------------------------------------------------------------- 전할 주소

$targets = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::Ordinal)
$targetNames = New-Object 'System.Collections.Generic.List[string]'
$pageNames = New-Object 'System.Collections.Generic.List[string]'

function Get-HeaderList($headers) {
    $list = New-Object 'System.Collections.Generic.List[object]'
    if (Test-JsonObject $headers) {
        foreach ($p in $headers.PSObject.Properties) {
            $value = ''
            if ($null -ne $p.Value) { $value = [string]$p.Value }
            $list.Add(@{ Name = $p.Name; Value = $value })
        }
    }
    return ,$list
}

function Add-Target([string]$name, $url, $headers, [bool]$fromMcp) {
    $address = ''
    if ($url -is [string]) { $address = $url.Trim() }
    if ($address.Length -eq 0) {
        Write-Host ("'" + $name + "'은 주소(url)가 없어 넘어갑니다.")
        return
    }
    if ($targets.ContainsKey($name)) { return }
    $targets[$name] = @{ Url = $address.TrimEnd('/'); Headers = (Get-HeaderList $headers) }
    $targetNames.Add($name)
    if ($fromMcp) { $pageNames.Add($name) }
}

$mcpJson = Read-JsonFile $Mcp
if (Test-JsonObject $mcpJson) {
    $servers = Get-JsonProperty $mcpJson 'servers'
    if ($null -eq $servers) { $servers = Get-JsonProperty $mcpJson 'mcpServers' }
    if ($null -eq $servers) { $servers = $mcpJson }
    if (Test-JsonObject $servers) {
        foreach ($p in $servers.PSObject.Properties) {
            $url = Get-JsonProperty $p.Value 'url'
            if (-not ($url -is [string]) -or $url.Trim().Length -eq 0) { $url = Get-JsonProperty $p.Value 'serverUrl' }
            Add-Target $p.Name $url (Get-JsonProperty $p.Value 'headers') $true
        }
    }
}

$port = 8765
$origins = New-Object 'System.Collections.Generic.List[string]'
$configTargets = $null

function Get-OriginList($json) {
    $list = New-Object 'System.Collections.Generic.List[string]'
    $value = Get-JsonProperty $json 'origins'
    if ($null -ne $value) {
        foreach ($item in @($value)) {
            if ($item -is [string]) { $list.Add($item) }
        }
    }
    return ,$list
}

$configJson = Read-JsonFile $Config
if (Test-JsonObject $configJson) {
    $portValue = Get-JsonProperty $configJson 'port'
    if ($null -ne $portValue) { $port = [int]$portValue }
    $origins = Get-OriginList $fileJsonJson
    $configTargets = Get-JsonProperty $configJson 'targets'
    if (Test-JsonObject $configTargets) {
        foreach ($p in $configTargets.PSObject.Properties) {
            if ($p.Value -is [string]) {
                Add-Target $p.Name $p.Value $null $false
            } else {
                Add-Target $p.Name (Get-JsonProperty $p.Value 'url') (Get-JsonProperty $p.Value 'headers') $false
            }
        }
    }
}

if ($targetNames.Count -eq 0) {
    Write-Host ('전할 주소가 없습니다. mcp.json을 이 파일 옆에 두어 주세요: ' + $Mcp)
    exit 1
}

# ---------------------------------------------------------------- 페이지용 MCP 파일

$pageServers = New-Object System.Collections.Specialized.OrderedDictionary
foreach ($name in $pageNames) {
    $entry = New-Object System.Collections.Specialized.OrderedDictionary
    $entry['type'] = 'http'
    $entry['url'] = 'http://localhost:' + $port + '/' + [System.Uri]::EscapeDataString($name)
    $left = New-Object System.Collections.Specialized.OrderedDictionary
    foreach ($h in $targets[$name].Headers) {
        if ($h.Value.Contains('${')) { $left[$h.Name] = $h.Value }
    }
    if ($left.Count -gt 0) { $entry['headers'] = $left }
    $pageServers[$name] = $entry
}
$pageJson = New-Object System.Collections.Specialized.OrderedDictionary
$pageJson['servers'] = $pageServers
$pagePath = Join-Path ([System.IO.Path]::GetDirectoryName($Mcp)) 'mcp_page.json'
Write-JsonFile $pagePath $pageJson

# ---------------------------------------------------------------- 켜기

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:' + $port + '/')
$listener.Start()

$handler = New-Object System.Net.Http.HttpClientHandler
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$client = New-Object System.Net.Http.HttpClient $handler
$client.Timeout = [System.TimeSpan]::FromMinutes(10)

Write-Host '문답 빌더 중계 프로그램을 켰습니다. 이 창을 닫으면 꺼집니다.'
foreach ($name in $targetNames) {
    Write-Host ('http://localhost:' + $port + '/' + $name + '  ->  ' + $targets[$name].Url)
}
Write-Host ("웹 페이지의 설정에서 'mcp.json 파일 열기'를 눌러 이 파일을 열어 주세요: " + $pagePath)

# ---------------------------------------------------------------- 요청 처리

$skipHeaders = @('host', 'connection', 'content-length', 'origin', 'referer', 'accept-encoding', 'cookie', 'keep-alive', 'transfer-encoding', 'expect', 'te', 'upgrade', 'user-agent', 'pragma', 'cache-control', 'dnt', 'priority')
$skipPrefixes = @('sec-', 'access-control-', 'proxy-')
$contentHeaderNames = @('allow', 'content-disposition', 'content-encoding', 'content-language', 'content-location', 'content-md5', 'content-range', 'content-type', 'expires', 'last-modified')

function Get-Now {
    return (Get-Date).ToString('HH:mm:ss')
}

function Test-SkipHeader([string]$name) {
    $lower = $name.ToLowerInvariant()
    if ($skipHeaders -contains $lower) { return $true }
    foreach ($prefix in $skipPrefixes) {
        if ($lower.StartsWith($prefix)) { return $true }
    }
    return $false
}

function Send-Text($response, [int]$status, [string]$text) {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
    $response.StatusCode = $status
    $response.ContentType = 'text/plain; charset=utf-8'
    $response.ContentLength64 = $bytes.Length
    if ($bytes.Length -gt 0) { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
}

function Test-Origin([string]$origin) {
    # mcp_relay.json에서 페이지를 지우면 다시 묻도록 요청마다 파일의 origins를 확인
    try {
        $fileJson = Read-JsonFile $Config
        $script:origins = Get-OriginList $fileJson
        if (Test-JsonObject $fileJson) {
            $fileTargets = Get-JsonProperty $fileJson 'targets'
            if (Test-JsonObject $fileTargets) { $script:configTargets = $fileTargets }
        }
    } catch { }
    if ($script:origins.Contains($origin)) { return $true }

    Write-Host -NoNewline ((Get-Now) + ' ' + $origin + ' 에서 요청이 왔습니다. 이 페이지를 허락할까요? (y/n)')
    $answer = [System.Console]::ReadLine()
    if ($null -ne $answer -and $answer.StartsWith('y', [System.StringComparison]::OrdinalIgnoreCase)) {
        $script:origins.Add($origin)
        $out = New-Object System.Collections.Specialized.OrderedDictionary
        $out['port'] = $port
        $out['origins'] = $script:origins
        if (Test-JsonObject $script:configTargets) {
            $out['targets'] = $script:configTargets
        } else {
            $out['targets'] = (New-Object System.Collections.Specialized.OrderedDictionary)
        }
        Write-JsonFile $Config $out
        Write-Host '허락했습니다. 다음부터는 묻지 않습니다.'
        return $true
    }
    Write-Host '받지 않았습니다.'
    return $false
}

function Invoke-Relay($context) {
    $request = $context.Request
    $response = $context.Response
    $method = $request.HttpMethod.ToUpperInvariant()

    # 페이지 허락
    $origin = $request.Headers['Origin']
    if ($null -ne $origin) {
        if (-not (Test-Origin $origin)) {
            Send-Text $response 403 ('origin not allowed: ' + $origin)
            return
        }
        $response.AddHeader('Access-Control-Allow-Origin', $origin)
        $response.AddHeader('Vary', 'Origin')
        $response.AddHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id')
    }

    # 받는 요청
    if ($method -eq 'OPTIONS') {
        $response.AddHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS')
        $asked = $request.Headers['Access-Control-Request-Headers']
        if ($null -ne $asked) { $response.AddHeader('Access-Control-Allow-Headers', $asked) }
        $response.AddHeader('Access-Control-Allow-Private-Network', 'true')
        $response.AddHeader('Access-Control-Max-Age', '600')
        $response.StatusCode = 204
        $response.ContentLength64 = 0
        return
    }
    if ($method -ne 'POST' -and $method -ne 'DELETE') {
        Send-Text $response 405 'POST only'
        return
    }

    $raw = $request.RawUrl
    $query = ''
    $mark = $raw.IndexOf('?')
    if ($mark -ge 0) {
        $query = $raw.Substring($mark)
        $raw = $raw.Substring(0, $mark)
    }
    $path = $raw.TrimStart('/')
    $rest = ''
    $slash = $path.IndexOf('/')
    if ($slash -ge 0) {
        $rest = $path.Substring($slash)
        $path = $path.Substring(0, $slash)
    }
    $name = [System.Uri]::UnescapeDataString($path)

    if (-not $targets.ContainsKey($name)) {
        Send-Text $response 404 ('no target: ' + $name)
        Write-Host ((Get-Now) + " 없음  targets에 '" + $name + "'이 없습니다.")
        return
    }
    $target = $targets[$name]

    # 요청 전달
    $body = New-Object byte[] 0
    if ($request.HasEntityBody) {
        $memory = New-Object System.IO.MemoryStream
        $request.InputStream.CopyTo($memory)
        $body = $memory.ToArray()
    }

    $message = New-Object System.Net.Http.HttpRequestMessage (New-Object System.Net.Http.HttpMethod $method), ($target.Url + $rest + $query)
    $sent = New-Object 'System.Collections.Generic.List[string]'
    $contentHeaders = New-Object 'System.Collections.Generic.List[object]'
    foreach ($key in $request.Headers.AllKeys) {
        if ($null -eq $key) { continue }
        if (Test-SkipHeader $key) { continue }
        $sent.Add($key.ToLowerInvariant())
        $value = $request.Headers[$key]
        if ($contentHeaderNames -contains $key.ToLowerInvariant()) {
            $contentHeaders.Add(@{ Name = $key; Value = $value })
        } else {
            [void]$message.Headers.TryAddWithoutValidation($key, $value)
        }
    }
    foreach ($h in $target.Headers) {
        if ($sent -contains $h.Name.ToLowerInvariant()) { continue }
        if ($contentHeaderNames -contains $h.Name.ToLowerInvariant()) {
            $contentHeaders.Add(@{ Name = $h.Name; Value = $h.Value })
        } else {
            [void]$message.Headers.TryAddWithoutValidation($h.Name, $h.Value)
        }
    }
    if ($body.Length -gt 0 -or $contentHeaders.Count -gt 0 -or $method -eq 'POST') {
        $message.Content = [System.Net.Http.ByteArrayContent]::new($body)
        foreach ($h in $contentHeaders) {
            [void]$message.Content.Headers.TryAddWithoutValidation($h.Name, $h.Value)
        }
    }

    $answer = $null
    try {
        $answer = $client.SendAsync($message, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    } catch {
        $cause = $_.Exception.GetBaseException()
        $unreachable = $false
        $e = $_.Exception
        while ($null -ne $e) {
            if ($e -is [System.Net.Http.HttpRequestException] -or $e -is [System.Net.WebException] -or $e -is [System.Net.Sockets.SocketException] -or $e -is [System.OperationCanceledException]) { $unreachable = $true }
            $e = $e.InnerException
        }
        if (-not $unreachable) { throw }
        Send-Text $response 502 ('relay could not reach target: ' + $name)
        Write-Host ((Get-Now) + ' 실패  ' + $name + ' 에 닿지 못했습니다. ' + $cause.Message)
        return
    }

    try {
        $status = [int]$answer.StatusCode
        $response.StatusCode = $status
        if ($null -ne $answer.Content -and $answer.Content.Headers.Contains('Content-Type')) {
            $response.ContentType = (@($answer.Content.Headers.GetValues('Content-Type')) -join ', ')
        }
        if ($answer.Headers.Contains('Mcp-Session-Id')) {
            $response.AddHeader('Mcp-Session-Id', (@($answer.Headers.GetValues('Mcp-Session-Id')) -join ', '))
        }
        if ($status -lt 200 -or $status -eq 204 -or $status -eq 304 -or $null -eq $answer.Content) {
            $response.ContentLength64 = 0
        } else {
            $response.SendChunked = $true
            $script:started = $true
            $stream = $answer.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
            $output = $response.OutputStream
            $buffer = New-Object byte[] 8192
            while ($true) {
                $count = $stream.Read($buffer, 0, $buffer.Length)
                if ($count -le 0) { break }
                $output.Write($buffer, 0, $count)
                $output.Flush()
            }
        }
        Write-Host ((Get-Now) + ' ' + $method + ' ' + $name + $rest + ' -> ' + $status)
    } finally {
        $answer.Dispose()
    }
}

$started = $false
while ($listener.IsListening) {
    $context = $listener.GetContext()
    $started = $false
    try {
        Invoke-Relay $context
    } catch {
        $cause = $_.Exception.GetBaseException()
        Write-Host ('오류  ' + $cause.Message)
        if ($started) {
            try { $context.Response.Abort() } catch { }
        } else {
            try {
                $context.Response.StatusCode = 502
                $context.Response.ContentLength64 = 0
            } catch { }
        }
    }
    try { $context.Response.Close() } catch { }
}
