/** A text-only sender monogram. Never requests a remote image. */
export function senderMonogram(party: string): string {
 const name=party.trim().split("@")[0].replace(/[._-]+/g," ").trim();
 const words=name.split(/\s+/u).filter(Boolean);
 return (words.length>1?[...words[0]][0]+[...words[words.length-1]][0]:[...(words[0]??"")].slice(0,2).join("")).toLocaleUpperCase() || "?";
}
/** Counts are whole-folder server totals, not inferred from loaded pages. */
export function inboxWorkspaceCounts(folders: Partial<Record<"inbox"|"starred"|"scheduled",{total:number;unread:number}>> | undefined, loading:boolean) {
 if(loading) return {unread:null,starred:null,scheduled:null};
 return {unread:folders?.inbox?.unread??null,starred:folders?.starred?.total??null,scheduled:folders?.scheduled?.total??null};
}
