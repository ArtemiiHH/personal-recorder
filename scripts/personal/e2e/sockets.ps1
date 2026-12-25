param([int]$RootPid, [string]$Out)
# Appends each remote address held by the app's process tree until the app exits.
$seen = @{}
while (Get-Process -Id $RootPid -ErrorAction SilentlyContinue) {
	$all = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId
	$tree = @($RootPid)
	do {
		$before = $tree.Count
		$tree += $all | Where-Object { $tree -contains $_.ParentProcessId -and $tree -notcontains $_.ProcessId } | ForEach-Object { [int]$_.ProcessId }
	} while ($tree.Count -gt $before)
	Get-NetTCPConnection -ErrorAction SilentlyContinue |
		Where-Object { $tree -contains $_.OwningProcess -and $_.RemoteAddress -notmatch '^(127\.|0\.0\.0\.0|::1?$)' } |
		ForEach-Object {
			$key = "$($_.RemoteAddress):$($_.RemotePort)"
			if (-not $seen[$key]) { $seen[$key] = $true; Add-Content -Path $Out -Value $key }
		}
	Start-Sleep -Milliseconds 700
}
