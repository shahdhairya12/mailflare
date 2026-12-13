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
