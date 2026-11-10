export function companionEnabled(state,index,kind="terminal"){
 if(kind==="tower")return Boolean(state.rooms[index]);
 const requested=(state.companionEnabled??[true,true])[index];
 const target=(state.companionSetpoints??[24,24])[index];
 const temperature=(state.companionTemperatures??[26,26])[index];
 return Boolean(requested&&state.fanEnabled&&temperature>target&&(state.mode!==4||(state.hour>=8&&state.hour<23)));
}
