import type { DriveItemDto } from "@/lib/drive/types";
/** Counts reflect the loaded view, not the entire account or nested folder sizes. */
export function summarizeDriveView(items: readonly Pick<DriveItemDto,"kind"|"size"|"shared">[]) {
 return items.reduce((summary,item)=>{
  if(item.kind==="folder") summary.folders++;
  else {summary.files++;summary.bytes+=item.size;}
  if(item.shared) summary.shared++;
  return summary;
 },{folders:0,files:0,bytes:0,shared:0});
}

/** Recently modified files from the current authorized listing, never a cross-folder query. */
export function recentDriveFiles<T extends Pick<DriveItemDto,"kind"|"updatedAt"|"trashedAt">>(items: readonly T[], limit=4): T[] {
 return items.filter(item=>item.kind==="file"&&!item.trashedAt).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,Math.max(0,limit));
}
