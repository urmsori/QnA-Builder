# 문답 빌더 중계 프로그램.
# 웹 페이지가 다른 도메인의 MCP나 LLM에 보내는 요청을 이 PC에서 받아 그대로 전하고 답을 돌려준다.
# Windows에 들어 있는 PowerShell만 쓴다. mcp_relay.cmd를 두 번 눌러 켜고, 창을 닫으면 꺼진다.
param(
  [string]$Mcp = (Join-Path $PSScriptRoot 'mcp.json'),
  [string]$Config = (Join-Path $PSScriptRoot 'mcp_relay.json')
)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$script:port = 8765
$script:origins = @()
$script:extra = $null
$targets = @{}
function Add-Target([string]$name, $value) {
  $h = @{}
  if ($value -is [string]) { $url = $value }
  else {
    $url = [string]$value.url
    if ($value.headers) { foreach ($x in $value.headers.PSObject.Properties) { $h[$x.Name] = [string]$x.Value } }
  }
  if (-not $url) { Write-Host "  '$name'은 주소(url)가 없어 넘어갑니다."; return }
  $targets[$name] = @{ url = $url.TrimEnd('/'); headers = $h }
}

# mcp_relay.json은 없어도 된다. 포트, 허락한 페이지의 주소, MCP가 아닌 주소(LLM)를 적는다.
if (Test-Path $Config) {
  $cfg = Get-Content -Raw -Encoding UTF8 $Config | ConvertFrom-Json
  if ($cfg.port) { $script:port = [int]$cfg.port }
  $script:origins = @($cfg.origins | Where-Object { $_ })
  $script:extra = $cfg.targets
  if ($cfg.targets) { foreach ($p in $cfg.targets.PSObject.Properties) { Add-Target $p.Name $p.Value } }
}
# mcp.json은 VSCode의 형식 그대로 읽는다.
$pageServers = New-Object System.Collections.Specialized.OrderedDictionary
if (Test-Path $Mcp) {
  $m = Get-Content -Raw -Encoding UTF8 $Mcp | ConvertFrom-Json
  $servers = $m.servers
  if (-not $servers) { $servers = $m.mcpServers }
  if ($servers) {
    foreach ($p in $servers.PSObject.Properties) {
      Add-Target $p.Name $p.Value
      if (-not $targets.ContainsKey($p.Name)) { continue }
      $entry = New-Object System.Collections.Specialized.OrderedDictionary
      $entry['type'] = 'http'
      $entry['url'] = "http://localhost:$($script:port)/" + [Uri]::EscapeDataString($p.Name)
      # ${input:...}이 남은 헤더는 중계 프로그램이 채울 수 없다. 웹 페이지에서 토큰으로 바꿔 적게 그대로 넘긴다.
      $ask = New-Object System.Collections.Specialized.OrderedDictionary
      foreach ($k in @($targets[$p.Name].headers.Keys)) {
        if ($targets[$p.Name].headers[$k] -match '\$\{') { $ask[$k] = $targets[$p.Name].headers[$k]; $targets[$p.Name].headers.Remove($k) }
      }
      if ($ask.Count -gt 0) { $entry['headers'] = $ask }
      $pageServers[$p.Name] = $entry
    }
  }
}
if ($targets.Count -eq 0) { Write-Host "전할 주소가 없습니다. mcp.json을 이 파일 옆에 두어 주세요: $Mcp"; exit 1 }
# 웹 페이지의 설정에서 열 mcp.json을 만든다. 주소는 이 PC의 중계 프로그램이고 토큰은 들어 있지 않다.
$pageFile = Join-Path (Split-Path -Parent $Mcp) 'mcp_page.json'
if ($pageServers.Count -gt 0) {
  $doc = New-Object System.Collections.Specialized.OrderedDictionary
  $doc['servers'] = $pageServers
  [IO.File]::WriteAllText($pageFile, ($doc | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
}

function Save-Origins {
  $doc = New-Object System.Collections.Specialized.OrderedDictionary
  $doc['port'] = $script:port
  $doc['origins'] = @($script:origins)
  if ($script:extra) { $doc['targets'] = $script:extra }
  [IO.File]::WriteAllText($Config, ($doc | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
}

# 브라우저가 붙이는 헤더와 연결에 딸린 헤더는 전하지 않는다.
$skip = @('host', 'connection', 'content-length', 'origin', 'referer', 'accept-encoding', 'cookie', 'keep-alive',
  'transfer-encoding', 'expect', 'te', 'upgrade', 'user-agent', 'pragma', 'cache-control', 'dnt', 'priority')

function Send-Text($res, [int]$status, [string]$text) {
  $bytes = [Text.Encoding]::UTF8.GetBytes($text)
  $res.StatusCode = $status
  $res.ContentType = 'text/plain; charset=utf-8'
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
  $res.Close()
}

function Relay($ctx) {
  $req = $ctx.Request
  $res = $ctx.Response
  $origin = $req.Headers['Origin']
  $stamp = (Get-Date).ToString('HH:mm:ss')

  # 설정 파일의 origins에 적힌 페이지에서 온 요청만 받는다.
  if ($origin) {
    if (-not ($script:origins -contains $origin)) {
      # 처음 보는 페이지에서 요청이 오면 이 창에서 사용자에게 묻는다. 허락한 주소는 mcp_relay.json에 남긴다.
      $answer = ''
      try { $answer = Read-Host "$stamp $origin 에서 요청이 왔습니다. 이 페이지를 허락할까요? (y/n)" } catch { }
      if ($answer -match '^[yY]') { $script:origins += $origin; Save-Origins; Write-Host "  허락했습니다. 다음부터는 묻지 않습니다." }
      else {
        Write-Host "  받지 않았습니다."
        Send-Text $res 403 "origin not allowed: $origin"
        return
      }
    }
    $res.Headers['Access-Control-Allow-Origin'] = $origin
    $res.Headers['Vary'] = 'Origin'
    $res.Headers['Access-Control-Expose-Headers'] = 'Mcp-Session-Id'
  }

  # 브라우저가 먼저 보내는 확인 요청에 답한다.
  if ($req.HttpMethod -eq 'OPTIONS') {
    $res.Headers['Access-Control-Allow-Methods'] = 'POST, DELETE, OPTIONS'
    $asked = $req.Headers['Access-Control-Request-Headers']
    if ($asked) { $res.Headers['Access-Control-Allow-Headers'] = $asked }
    $res.Headers['Access-Control-Allow-Private-Network'] = 'true'
    $res.Headers['Access-Control-Max-Age'] = '600'
    $res.StatusCode = 204
    $res.Close()
    return
  }
  if ($req.HttpMethod -ne 'POST' -and $req.HttpMethod -ne 'DELETE') { Send-Text $res 405 'POST only'; return }

  # 주소의 첫 마디가 설정 파일의 targets에 적힌 이름이다. 나머지 마디는 그 주소 뒤에 붙인다.
  $path = $req.Url.AbsolutePath.TrimStart('/')
  $cut = $path.IndexOf('/')
  if ($cut -lt 0) { $name = $path; $rest = '' } else { $name = $path.Substring(0, $cut); $rest = $path.Substring($cut) }
  $name = [Uri]::UnescapeDataString($name)
  if (-not $targets.ContainsKey($name)) {
    Write-Host "$stamp 없음  targets에 '$name'이 없습니다."
    Send-Text $res 404 "no target: $name"
    return
  }
  $target = $targets[$name]
  $url = $target.url + $rest + $req.Url.Query

  $out = [System.Net.HttpWebRequest]::Create($url)
  $out.Method = $req.HttpMethod
  $out.Timeout = 600000
  $out.ReadWriteTimeout = 600000
  $out.AllowAutoRedirect = $false
  $sent = @{}
  foreach ($k in $req.Headers.AllKeys) {
    $low = $k.ToLower()
    if ($skip -contains $low -or $low.StartsWith('sec-') -or $low.StartsWith('access-control-') -or $low.StartsWith('proxy-')) { continue }
    $v = $req.Headers[$k]
    if ($low -eq 'content-type') { $out.ContentType = $v }
    elseif ($low -eq 'accept') { $out.Accept = $v }
    else { try { $out.Headers[$k] = $v; $sent[$low] = $true } catch { } }
  }
  # 설정 파일에 적어 둔 헤더는 웹 페이지가 보내지 않았을 때 붙인다.
  foreach ($k in $target.headers.Keys) {
    if (-not $sent.ContainsKey($k.ToLower())) { $out.Headers[$k] = $target.headers[$k] }
  }
  if ($req.HasEntityBody) {
    $body = New-Object System.IO.MemoryStream
    $req.InputStream.CopyTo($body)
    $out.ContentLength = $body.Length
    $up = $out.GetRequestStream()
    $body.WriteTo($up)
    $up.Close()
  } elseif ($req.HttpMethod -eq 'POST') { $out.ContentLength = 0 }

  $back = $null
  try { $back = $out.GetResponse() }
  catch {
    $e = $_.Exception
    while ($e -and -not ($e -is [System.Net.WebException])) { $e = $e.InnerException }
    if ($e -and $e.Response) { $back = $e.Response }
    else {
      Write-Host "$stamp 실패  $name 에 닿지 못했습니다. $($_.Exception.Message)"
      Send-Text $res 502 "relay could not reach target: $name"
      return
    }
  }

  $status = [int]$back.StatusCode
  $res.StatusCode = $status
  if ($back.ContentType) { $res.ContentType = $back.ContentType }
  $sid = $back.Headers['Mcp-Session-Id']
  if ($sid) { $res.Headers['Mcp-Session-Id'] = $sid }
  $down = $back.GetResponseStream()
  $buf = New-Object byte[] 8192
  $n = $down.Read($buf, 0, $buf.Length)
  if ($n -le 0) { $res.ContentLength64 = 0 }
  else {
    $res.SendChunked = $true
    while ($n -gt 0) {
      $res.OutputStream.Write($buf, 0, $n)
      $res.OutputStream.Flush()
      $n = $down.Read($buf, 0, $buf.Length)
    }
  }
  $back.Close()
  $res.Close()
  Write-Host "$stamp $($req.HttpMethod) $name$rest -> $status"
}

$listener = New-Object System.Net.HttpListener
$port = $script:port
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "문답 빌더 중계 프로그램을 켰습니다. 이 창을 닫으면 꺼집니다."
foreach ($k in $targets.Keys) { Write-Host "  http://localhost:$port/$k  ->  $($targets[$k].url)" }
if ($pageServers.Count -gt 0) { Write-Host "웹 페이지의 설정에서 'mcp.json 파일 열기'를 눌러 이 파일을 열어 주세요: $pageFile" }
try {
  while ($listener.IsListening) {
    $task = $listener.GetContextAsync()
    while (-not $task.AsyncWaitHandle.WaitOne(200)) { }
    $ctx = $task.GetAwaiter().GetResult()
    try { Relay $ctx }
    catch {
      Write-Host "오류  $($_.Exception.Message)"
      try { $ctx.Response.StatusCode = 502; $ctx.Response.Close() } catch { }
    }
  }
} finally { $listener.Stop() }
