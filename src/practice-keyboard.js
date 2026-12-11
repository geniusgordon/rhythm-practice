export function acceptsPracticeKey(event) {
  if(event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return false;
  const target=event.target;
  if(target?.isContentEditable||target?.closest?.('[contenteditable]:not([contenteditable="false"])'))return false;
  if(target?.closest?.('[role="combobox"],[role="listbox"],[role="option"],[role="dialog"]'))return false;
  const tag=target?.tagName;
  if(tag==='TEXTAREA'||tag==='SELECT')return false;
  if(tag==='INPUT'&&!['number','button','submit','checkbox','radio','range'].includes(target.type))return false;
  return true;
}
