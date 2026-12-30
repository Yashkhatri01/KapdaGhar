' Creates "KapdaGhar" and "Stop KapdaGhar" shortcuts on the Windows 7 Desktop
Option Explicit

Dim shell, fso, baseDir, desktopPath, sc, stopSc
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
desktopPath = shell.SpecialFolders("Desktop")

' Main launcher shortcut
Set sc = shell.CreateShortcut(desktopPath & "\KapdaGhar.lnk")
sc.TargetPath = "wscript.exe"
sc.Arguments = """" & baseDir & "\launch-hidden.vbs"""
sc.WorkingDirectory = baseDir
sc.Description = "Start KapdaGhar Offline Shop Manager"

If fso.FileExists(baseDir & "\kapdaghar.ico") Then
    sc.IconLocation = baseDir & "\kapdaghar.ico,0"
End If

sc.Save

' Stop server shortcut (optional utility)
Set stopSc = shell.CreateShortcut(desktopPath & "\Stop KapdaGhar.lnk")
stopSc.TargetPath = baseDir & "\stop-kapdaghar.bat"
stopSc.WorkingDirectory = baseDir
stopSc.Description = "Stop KapdaGhar background server"
stopSc.Save

MsgBox "Desktop shortcuts created successfully!" & vbCrLf & vbCrLf & _
       "Double-click 'KapdaGhar' on your Desktop to open the app.", _
       64, "KapdaGhar Setup"
