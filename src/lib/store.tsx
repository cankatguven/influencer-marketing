// Compatibility facade; new modules should import state/ or infrastructure/ directly.
export { getFile,saveFile } from "@/infrastructure/media-storage";
export { StoreProvider,useStore } from "@/state/workspace-provider";
