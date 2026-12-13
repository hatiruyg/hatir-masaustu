!macro customInit
  nsExec::Exec 'taskkill /F /IM "Hatir.exe" /T'
  nsExec::Exec 'taskkill /F /IM "Hatır.exe" /T'
  Sleep 800
!macroend
