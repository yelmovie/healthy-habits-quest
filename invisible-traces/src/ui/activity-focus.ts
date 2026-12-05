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
 if(action==='experiment-action'&&state.experiment.action)return ['[data-action="predict"]'];
 if(action==='difference'&&state.experiment.pinned)return ['[data-action="explain"]'];
 if(action==='lab'&&focused.closest('.actionbar'))return ['.lab-device button','.lab-tab.selected'];
 if(action==='explain'&&state.experiment.explanation)return ['[data-action="reflect"]'];
 if(action==='source'&&state.timeline.source==='book')return ['[data-action="intervene"]'];
 if(state.route==='P03'&&action==='link-target'&&!view.clue)return ['.source-card:not(.linked)','.source-card','.actionbar [data-action="next"]'];
 const next:Partial<Record<Route,string[]>>={
  P02:view.replacement?['.evidence-slot.filled']:['[data-action="clue"]'],
  P03:['.target-card','.source-card:not(.linked)'],
  P04:['.impact-domain','.impact-effect'],
 };
 return [same,field,...(next[state.route]??[])].filter(Boolean);
}
