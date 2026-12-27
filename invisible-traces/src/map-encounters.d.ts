export type MapEncounterSound='swing'|'hit'|'finish'|'exit'|'appear'|'contact';
export type MapPoint={x:number;y:number};
export type MapReaction={kind:'attack'|'hurt';direction:1|-1;dx:number;frame:number};
export type MapReactions={hero:MapReaction|null;ally:MapReaction|null};
export interface MapEncounterStage extends MapPoint{id:string;name:string;lines:string[];speaker?:string;prop?:string;hit?:string[];finish?:string}
export function mountMapEncounters(options:{requiredFoes?:number;clearStage?:()=>string|number|null|undefined;host:HTMLElement;controls?:HTMLElement;stages:MapEncounterStage[];progress?:Record<string,number>;onSave?:(patch:Record<string,number>,leaving:()=>boolean)=>void;speaking?:(text:string)=>boolean;blocked?:()=>boolean;reduced?:()=>boolean;art:{left:string;right?:string;frames?:number};tone?:(kind:MapEncounterSound,hits:number)=>void;palette?:string;reach?:number;contact?:number;effect?:string}):{update:(input:{hero:MapPoint;ally?:MapPoint;project:(point:MapPoint)=>MapPoint;scale?:number;now?:number})=>MapReactions;destroy:()=>void};
