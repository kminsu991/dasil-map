# 다실 지도 로그인 테스트 서버 (윈도우용. 맥·리눅스는 server.py, 둘은 똑같이 일합니다)
#
# 쓰는 법: 저장소 폴더에서 PowerShell로
#   powershell -NoProfile -ExecutionPolicy Bypass -File "로그인 테스트 서버/server.ps1"
# 그다음 브라우저로 http://localhost:8124 를 엽니다. 끌 때는 Ctrl+C.
#
# - 가입자는 data/users.json, 찜·다녀왔어요 기록은 data/records.json 에 저장합니다.
#   두 파일은 .gitignore 에 있어 GitHub에 올라가지 않습니다.
# - 비밀번호는 그대로 저장하지 않습니다. 가입자마다 다른 소금값(salt)을 붙여
#   PBKDF2-HMAC-SHA256으로 600,000번 섞은 해시만 저장합니다. 되돌릴 수 없습니다.
# - 로그인하면 쿠키(HttpOnly, SameSite=Strict)로 세션 번호만 줍니다. 서버를 끄면 모두 로그아웃됩니다.
param($root = (Resolve-Path "$PSScriptRoot/..").Path, $here = $PSScriptRoot)
$port = 8124; $iter = 600000; $day = 86400
$origins = @("http://localhost:$port", "http://127.0.0.1:$port")
$data = Join-Path $here 'data'; New-Item -ItemType Directory -Force $data | Out-Null
$usersFile = Join-Path $data 'users.json'; $recordsFile = Join-Path $data 'records.json'
$types = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.png'='image/png';'.webmanifest'='application/manifest+json'}
$sessions = @{}  # 세션 번호 -> @{id; until}
$fails = @{}     # 아이디 -> @{n; last}
$utf8 = New-Object Text.UTF8Encoding $false

function Now { [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() }
function To-Hash($o) {  # ConvertFrom-Json 결과를 해시테이블로 (PowerShell 5.1에는 -AsHashtable이 없음)
  if ($o -is [Management.Automation.PSCustomObject]) { $h = [ordered]@{}; foreach ($p in $o.PSObject.Properties) { $h[$p.Name] = To-Hash $p.Value }; return $h }
  if ($o -is [Array]) { return ,@($o | ForEach-Object { To-Hash $_ }) }
  return $o
}
function Load($f) { if (Test-Path $f) { try { $t = [IO.File]::ReadAllText($f, $utf8); if ($t.Trim()) { return To-Hash ($t | ConvertFrom-Json) } } catch {} }; return [ordered]@{} }
function Save($f, $o) { $tmp = "$f.tmp"; [IO.File]::WriteAllText($tmp, ($o | ConvertTo-Json -Depth 6), $utf8); Move-Item -Force $tmp $f }
function Hash-Pw([string]$pw, [byte[]]$salt, [int]$n) {
  $k = New-Object Security.Cryptography.Rfc2898DeriveBytes(([Text.Encoding]::UTF8.GetBytes($pw)), $salt, $n, [Security.Cryptography.HashAlgorithmName]::SHA256)
  try { return $k.GetBytes(32) } finally { $k.Dispose() }
}
function Same([byte[]]$a, [byte[]]$b) { if ($a.Length -ne $b.Length) { return $false }; $d = 0; for ($i = 0; $i -lt $a.Length; $i++) { $d = $d -bor ($a[$i] -bxor $b[$i]) }; return $d -eq 0 }
function Check-Pw($u, [string]$pw) {
  $n = $iter; if ($u['iter']) { $n = [int]$u['iter'] }
  return Same ([Convert]::FromBase64String($u['hash'])) (Hash-Pw $pw ([Convert]::FromBase64String($u['salt'])) $n)
}
function Good-Pw($pw) { return ($pw -is [string]) -and $pw.Length -ge 8 -and $pw.Length -le 64 }
function New-Token { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); return [Convert]::ToBase64String($b).TrimEnd('=').Replace('+', '-').Replace('/', '_') }
function Token($r) { $ck = $r.Headers['Cookie']; if ($ck -and $ck -cmatch '(?:^|;\s*)dasil=([A-Za-z0-9_-]{20,64})') { return $Matches[1] }; return $null }
function Who($r) {
  $t = Token $r; if (-not $t -or -not $sessions.ContainsKey($t)) { return $null }
  $s = $sessions[$t]; if ($s.until -lt (Now)) { $sessions.Remove($t); return $null }; return $s.id
}
function Start-Session($c, $id) {
  $t = New-Token; $sessions[$t] = @{ id = $id; until = (Now) + 7 * $day }
  $c.Response.AppendHeader('Set-Cookie', "dasil=$t; HttpOnly; SameSite=Strict; Path=/; Max-Age=$(7 * $day)")
}
function End-Cookie($c) { $c.Response.AppendHeader('Set-Cookie', 'dasil=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0') }
function Reply($c, $code, $obj) {
  $b = $utf8.GetBytes(($obj | ConvertTo-Json -Depth 6 -Compress))
  $c.Response.StatusCode = $code; $c.Response.ContentType = 'application/json; charset=utf-8'; $c.Response.OutputStream.Write($b, 0, $b.Length)
}
function Read-Body($r) {  # 다른 사이트에서 보낸 요청은 받지 않고, 작은 JSON만 받음
  if ($origins -notcontains $r.Headers['Origin'] -or "$($r.ContentType)" -notmatch 'application/json' -or $r.ContentLength64 -gt 60000) { return $null }
  $t = (New-Object IO.StreamReader($r.InputStream, $utf8)).ReadToEnd(); if (-not $t.Trim()) { $t = '{}' }
  try { $o = $t | ConvertFrom-Json } catch { return $null }
  if ($o -isnot [Management.Automation.PSCustomObject]) { return $null }; return To-Hash $o
}

$l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:$port/"); $l.Start()  # localhost는 관리자 권한 없이 열 수 있어요
Write-Host "다실 지도 로그인 테스트 서버: http://localhost:$port  (끄려면 Ctrl+C)"
Write-Host "가입자 파일: $usersFile"
while ($true) {
  $c = $l.GetContext()
  try {
    $r = $c.Request; $p = $r.Url.AbsolutePath; $m = $r.HttpMethod
    $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.Headers.Add('X-Content-Type-Options', 'nosniff')
    if ($m -eq 'GET' -and $p -eq '/api/me') {
      $id = Who $r; if ($id) { Reply $c 200 @{ id = $id } } else { Reply $c 401 @{ error = 'login'; server = $true } }
    }
    elseif ($m -eq 'GET' -and $p -eq '/api/mine') {
      $id = Who $r
      if (-not $id) { Reply $c 401 @{ error = 'login' } }
      else {
        $rec = (Load $recordsFile)[$id]; $fav = @(); $been = @{}
        if ($rec) { if ($rec['fav']) { $fav = @($rec['fav']) }; if ($rec['been']) { $been = $rec['been'] } }
        Reply $c 200 @{ fav = $fav; been = $been }
      }
    }
    elseif ($m -eq 'PUT' -and $p -eq '/api/mine') {
      $id = Who $r
      if (-not $id) { Reply $c 401 @{ error = 'login' } }
      else {
        $b = Read-Body $r; $ok = $false
        if ($b -and ($b['fav'] -is [Array] -or $null -ne $b['fav']) -and $b['been'] -is [Collections.IDictionary]) {
          $fav = @($b['fav'] | Where-Object { $_ -ne $null }); $been = $b['been']; $ok = $fav.Count -le 1000 -and $been.Count -le 1000
          foreach ($x in $fav) { if (-not ($x -is [string] -and $x -cmatch '^[a-z0-9]{1,40}$')) { $ok = $false } }
          foreach ($k in @($been.Keys)) { $v = $been[$k]; if (-not ($k -cmatch '^[a-z0-9]{1,40}$' -and $v -is [string] -and $v -cmatch '^\d{4}-\d{2}-\d{2}$')) { $ok = $false } }
        }
        if (-not $ok) { Reply $c 400 @{ error = 'bad_request' } }
        else {
          $recs = Load $recordsFile
          $recs[$id] = [ordered]@{ fav = @($fav | Select-Object -Unique); been = $been; updated = (Get-Date -Format 'yyyy-MM-dd HH:mm') }
          Save $recordsFile $recs; Reply $c 200 @{ ok = $true }
        }
      }
    }
    elseif ($m -eq 'POST' -and $p -like '/api/*') {
      $b = Read-Body $r
      if ($null -eq $b) { Reply $c 400 @{ error = 'bad_request' } }
      elseif ($p -eq '/api/signup') {
        $id = $b['id']; $pw = $b['pw']
        if (-not ($id -is [string] -and $id -cmatch '^[a-z0-9_]{4,20}$')) { Reply $c 400 @{ error = 'bad_id' } }
        elseif (-not (Good-Pw $pw)) { Reply $c 400 @{ error = 'bad_pw' } }
        else {
          $users = Load $usersFile
          if ($users.Contains($id)) { Reply $c 409 @{ error = 'taken' } }
          else {
            $salt = New-Object byte[] 16; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($salt)
            $users[$id] = [ordered]@{ salt = [Convert]::ToBase64String($salt); hash = [Convert]::ToBase64String((Hash-Pw $pw $salt $iter)); iter = $iter; created = (Get-Date -Format 'yyyy-MM-dd') }
            Save $usersFile $users; Start-Session $c $id; Reply $c 200 @{ id = $id }
          }
        }
      }
      elseif ($p -eq '/api/login') {
        $id = $b['id']; $pw = $b['pw']
        if (-not ($id -is [string]) -or -not ($pw -is [string]) -or $pw.Length -gt 64) { Reply $c 401 @{ error = 'wrong' } }
        else {
          $f = $fails[$id]
          if ($f -and $f.n -ge 5 -and (Now) - $f.last -lt 60) { Reply $c 429 @{ error = 'wait'; wait = [int](60 - ((Now) - $f.last)) + 1 } }
          else {
            $u = (Load $usersFile)[$id]
            if ($u -and (Check-Pw $u $pw)) { $fails.Remove($id); Start-Session $c $id; Reply $c 200 @{ id = $id } }
            else {
              if (-not $u) { Hash-Pw $pw (New-Object byte[] 16) $iter | Out-Null }  # 없는 아이디도 같은 시간이 걸리게
              $n = 1; if ($f) { $n = $f.n + 1 }; $fails[$id] = @{ n = $n; last = (Now) }
              Reply $c 401 @{ error = 'wrong' }
            }
          }
        }
      }
      elseif ($p -eq '/api/logout') { $t = Token $r; if ($t) { $sessions.Remove($t) }; End-Cookie $c; Reply $c 200 @{ ok = $true } }
      elseif ($p -eq '/api/leave') {
        $id = Who $r
        if (-not $id) { Reply $c 401 @{ error = 'login' } }
        else {
          $users = Load $usersFile; $u = $users[$id]
          if (-not $u -or -not ($b['pw'] -is [string]) -or -not (Check-Pw $u $b['pw'])) { Reply $c 401 @{ error = 'wrong' } }
          else {
            $recs = Load $recordsFile; $users.Remove($id); $recs.Remove($id); Save $usersFile $users; Save $recordsFile $recs
            foreach ($t in @($sessions.Keys)) { if ($sessions[$t].id -eq $id) { $sessions.Remove($t) } }
            End-Cookie $c; Reply $c 200 @{ ok = $true }
          }
        }
      }
      else { Reply $c 404 @{ error = 'not_found' } }
    }
    elseif ($m -eq 'GET') {
      if ($p -eq '/') { $p = '/index.html' }
      $f = $root + $p
      if (($p -cmatch '^/[a-z0-9-]+\.(html|css|js)$' -or $p -cmatch '^/(icons|cards)/[a-z0-9-]+\.png$' -or $p -eq '/manifest.webmanifest') -and (Test-Path -LiteralPath $f -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($f); $c.Response.ContentType = $types[[IO.Path]::GetExtension($p)]; $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else { $c.Response.StatusCode = 404 }
    }
    else { $c.Response.StatusCode = 404 }
  } catch { try { $c.Response.StatusCode = 500 } catch {} }
  try { $c.Response.Close() } catch {}
}
