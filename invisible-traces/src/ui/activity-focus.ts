import type {State,Route} from '../simulation/model';
import type {View} from './render';
// Re-rendering an activity must leave keyboard users on the same object or the next part of the task.
export function activityFocus(state:State,view:View): string[] {
 const focused=document.activeElement;
 if(!(focused instanceof HTMLElement)||!focused.matches(':focus-visible'))return [];
 if(focused.closest<HTMLElement>('.activity-layout')?.dataset.page!==state.route)return [];
 const action=focused.dataset.action,id=focused.dataset.id;
 const same=action?`[data-action="${CSS.escape(action)}"]${id===undefined?'':`[data-id="${CSS.escape(id)}"]`}`:'';
 const select=focused.dataset.select,range=focused.dataset.range;
 const field=select?`[data-select="${select}"]`:range?`[data-range="${range}"]`:'';
 if(action==='difference'&&state.experiment.pinned)return ['[data-action="reflect"]'];
 if(action==='spot')return ['.habit-pick:not([disabled])'];
 if(action==='spot-habit'&&!view.focus||action==='spot-next')return ['[data-action="spot"]','[data-action="spot-next"]','.actionbar [data-action="next"]'];
 if(state.route==='P03'&&action==='link-target'&&!view.clue)return ['.path-photo','.actionbar [data-action="next"]'];
 const next:Partial<Record<Route,string[]>>={
  P02:view.replacement?['.case-photo']:['[data-action="clue"]'],
  P03:['.path-card','.path-photo'],
  P04:['.who-card','.news-card'],
  // 짝을 맞힌 교실 카드와 낸 카드는 눌리지 않게 되므로 다음에 누를 카드로 옮긴다.
  P05:['.habit-card'],
  P06:['[data-action="deck-flip"]','.habit-card:not([disabled])'],
  P09:['.habit-pick:not([disabled])'],
  P10:['.ending-card [data-action="certificate"]'],
 };
 // 활동을 마치면 누르던 카드가 사라지므로 마지막에는 다음 단추로 옮긴다.
 return [same,field,...(next[state.route]??[]),'.actionbar [data-action="next"]'].filter(Boolean);
}
