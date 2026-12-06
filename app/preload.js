// игре видны только две функции оболочки: проверить и поставить обновление
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kg',{check:()=>ipcRenderer.invoke('kg-check'),update:()=>ipcRenderer.invoke('kg-update')});
