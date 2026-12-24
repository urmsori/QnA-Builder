# 문답 빌더 중계 프로그램.
# 웹 페이지가 다른 도메인의 MCP나 LLM에 보내는 요청을 이 PC에서 받아 그대로 전하고 답을 돌려준다.
# Windows에 들어 있는 PowerShell만 쓴다. mcp_relay.cmd를 두 번 눌러 켜고, 창을 닫으면 꺼진다.
param([string]$Config = (Join-Path $PSScriptRoot 'mcp_relay.json'))
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

if (-not (Test-Path $Config)) { Write-Host "설정 파일이 없습니다: $Config"; exit 1 }
$cfg = Get-Content -Raw -Encoding UTF8 $Config | ConvertFrom-Json
$port = 8765
if ($cfg.port) { $port = [int]$cfg.port }
$origins = @($cfg.origins | Where-Object { $_ })
$targets = @{}
if ($cfg.targets) {
  foreach ($p in $cfg.targets.PSObject.Properties) {
    $h = @{}
    if ($p.Value -is [string]) { $url = $p.Value }
    else {
      $url = [string]$p.Value.url
      if ($p.Value.headers) { foreach ($x in $p.Value.headers.PSObject.Properties) { $h[$x.Name] = [string]$x.Value } }
    }
    $targets[$p.Name] = @{ url = $url.TrimEnd('/'); headers = $h }
  }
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
    if (-not ($origins -contains $origin)) {
      Write-Host "$stamp 거절  $origin 에서 온 요청입니다. 받으려면 mcp_relay.json의 origins에 `"$origin`"을 넣고 다시 켜 주세요."
      Send-Text $res 403 "origin not allowed: $origin"
      return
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
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "문답 빌더 중계 프로그램을 켰습니다. 이 창을 닫으면 꺼집니다."
foreach ($k in $targets.Keys) { Write-Host "  http://localhost:$port/$k  ->  $($targets[$k].url)" }
if ($origins.Count -eq 0) { Write-Host "  origins가 비어 있습니다. 웹 페이지에서 요청하면 넣을 주소를 이 창에 알려 줍니다." }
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
