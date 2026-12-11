import React,{useContext,createContext} from 'react';
import {Button as ShadcnButton} from './components/ui/button.jsx';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './components/ui/select.jsx';
import {Tooltip,TooltipTrigger,TooltipContent} from './components/ui/tooltip.jsx';
export const EditorContext=createContext(null);
export function Button({title,children,...props}) {
  const button=<ShadcnButton type="button" variant="outline" aria-label={props['aria-label']??title} {...props}>{children}</ShadcnButton>;
  return title?<Tooltip><TooltipTrigger asChild>{button}</TooltipTrigger><TooltipContent className="ui-tooltip">{title}</TooltipContent></Tooltip>:button;
}
export function Field({label,id,value,onChange,items,disabled=false}) {
  const editor=useContext(EditorContext);
  const options=items.map(item=>typeof item==='string'?{value:item,label:item}:item);
  return <label htmlFor={id}>{label}<Select value={String(value)} disabled={disabled} onValueChange={onChange} onOpenChange={open=>editor?.set('selectOpen',open)}><SelectTrigger id={id} className="ui-select-trigger" aria-label={label}><SelectValue/></SelectTrigger><SelectContent position="popper" align="start" className="ui-select-content" collisionPadding={12}>{options.map(item=><SelectItem className="ui-select-item" key={item.value} value={String(item.value)}>{item.label}</SelectItem>)}</SelectContent></Select></label>;
}
