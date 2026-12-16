// A portable Edge app window. No installer, local server or privileged bridge.
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shlwapi.h>
#include <wchar.h>
int WINAPI wWinMain(HINSTANCE a,HINSTANCE b,LPWSTR c,int d) {
    wchar_t home[MAX_PATH],html[MAX_PATH],edge[MAX_PATH],url[4096],cmd[8192];
    DWORD size=4096;
    if(!GetModuleFileNameW(NULL,home,MAX_PATH)||!PathRemoveFileSpecW(home)||
       !PathCombineW(html,home,L"index.html")||!PathFileExistsW(html)||
       FAILED(UrlCreateFromPathW(html,url,&size,0))) goto fail;
    const wchar_t *roots[]={L"ProgramFiles(x86)",L"ProgramFiles",L"LOCALAPPDATA"};
    for(int i=0;i<3;i++){
        DWORD n=GetEnvironmentVariableW(roots[i],home,MAX_PATH);
        if(!n||n>=MAX_PATH||!PathCombineW(edge,home,L"Microsoft\\Edge\\Application\\msedge.exe")||!PathFileExistsW(edge))continue;
        swprintf(cmd,8192,L"\"%ls\" --app=\"%ls\"",edge,url);
        PROCESS_INFORMATION pi={0};STARTUPINFOW si={0};si.cb=sizeof(si);
        if(CreateProcessW(edge,cmd,NULL,NULL,FALSE,0,NULL,NULL,&si,&pi)){
            CloseHandle(pi.hThread);CloseHandle(pi.hProcess);return 0;
        }
    }
fail:
    MessageBoxW(NULL,L"Keep index.html beside the launcher and install Microsoft Edge, or open index.html in your browser.",L"2127",MB_ICONINFORMATION);
    return 1;
}
