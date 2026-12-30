' Silent launcher for KapdaGhar (runs start-kapdaghar.bat without showing a black CMD window)
Option Explicit

Dim shell, fso, baseDir, batPath
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
batPath = baseDir & "\start-kapdaghar.bat"

shell.CurrentDirectory = baseDir
shell.Run """" & batPath & """", 0, False
