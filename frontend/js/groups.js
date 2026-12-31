// Group navigation and presentation. Membership and task rules live in model.js.
function groupText(value){
 return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
}
function groupTag(t){
 const g=groupFor(s,t.groupId)
 return g?'<small class="groupTag">'+icon('Groups')+groupText(g.name)+'</small>':''
}
function memberNames(g){
 return g.members.map(i=>i===s.me?'You':people[i]).join(', ')
}
function groupFaces(g){
 return '<span class="groupFaces" aria-hidden="true">'+g.members.slice(0,3).map(portrait).join('')+'</span>'
}
function groupPosts(g){
 return s.tasks.filter(t=>t.groupId===g.id&&canSeeGroupPost(s,t))
}
function groupCount(n,word){
 return n+' '+word+(n===1?'':'s')
}
function groupsScreen(){
 const groups=myGroups(s)
 const start='<button class="newGroup primary" onclick="editGroup()">+ New group</button>'
 const summary=s.online?'<button class="vLink joinGroup" onclick="favorAccount.join()">Join with an invitation ↗</button><p class="groupFoot">Only group members see these posts. Joining never shares your GPS position.</p>':'<p class="groupFoot">Local demo · Members are profiles in this browser. Joining a group doesn’t share anyone’s location.</p>'
 if(!groups.length)return `<div class="firstGroup">
  <img src="${window.favorPhone?.ember()?'./circle-ember.svg':'./circle.svg'}" alt="" width="278" height="138">
  <h2>Bring your people together</h2>
  <p>Post a favor for your flatmates, classmates or friends. Only members of that group will see it.</p>
  ${start}${summary}</div>`
 return `<div class="groupBar"><span>${groupCount(groups.length,'group')} for ${people[s.me]}</span>${start}</div>
 <div class="groupList" data-animated-list>${groups.map(g=>{
  const open=groupPosts(g).filter(t=>!t.done&&t.helper===null).length
  return `<button class="groupEntry" data-group="${g.id}" onclick="go('Group',${g.id})">
   ${groupFaces(g)}<span><strong>${groupText(g.name)}</strong><small>${memberNames(g)}</small></span>
   <span class="groupCount">${open?open+' open':'View'} <span aria-hidden="true">›</span></span></button>`
 }).join('')}</div>${summary}`
}
function groupRoom(g){
 const posts=groupPosts(g)
 const open=posts.filter(t=>!t.done&&t.helper===null)
 const active=posts.filter(t=>!t.done&&t.helper!==null)
 const done=posts.filter(t=>t.done)
 const owner=s.me===g.owner
 const rows=list=>list.map(t=>{
  if(canViewFavor(s,t))return card(t)
  // Only the poster and helper can open the handover after acceptance.
  return `<div class="card groupProgress"><span class="tile t${t.job}">${icon(t.job)}</span><span><strong>${jobs[t.job]}</strong><small>${groupText(places[t.place][0])} · ${people[t.owner]}</small></span><b>${t.done?'Helped by ':'Helping · '}${people[t.helper]}</b></div>`
 }).join('')
 const section=(name,list)=>`<h2>${name} <em>${list.length}</em></h2><div data-animated-list>${rows(list)}</div>`
 return `<div class="groupRoom">
  <div class="groupRoster">
   <div class="groupBar">${groupFaces(g)}<button class="vLink editGroup" onclick="editGroup(${g.id})">${owner?'Manage members':'View members'} ↗</button></div>
   <p>${memberNames(g)}</p>
   <small>${groupCount(g.members.length,'member')} · Created by ${owner?'you':people[g.owner]}</small>
   ${s.online?favorSettings.groupLink(g)+(owner?'<button class="vLink inviteGroup" onclick="favorAccount.invite('+g.id+')">Invite a friend ↗</button>':''):groupLocationButton(g)}
   <button class="primary postGroup" onclick="go('New favor',null,'',${g.id})">+ Post a favor</button>
   <small>Members only · Accept within 1.5 km.</small>
  </div>
  <div class="groupPosts">
   ${section('Open favors',open)}
   ${open.length?'':`<div class="groupEmpty">${posts.length?'':window.favorPaper?.trail||''}<p>${posts.length?'No open favors right now.':'Post the first favor for this group.'}</p></div>`}
   ${active.length?section('In progress',active):''}
   ${done.length?section('Completed',done):''}
  </div>
 </div>`
}
function editGroup(id){
 if(s.online)return favorAccount.members(id)
 const g=groupFor(s,id)
 if(id!=null&&!g)return
 const owner=!g||s.me===g.owner
 const dialog=document.createElement('dialog')
 dialog.className='groupDialog'
 dialog.setAttribute('aria-labelledby','groupTitle')
 const personRow=i=>{
  const self=i===s.me,locked=g&&busyInGroup(s,g.id,i)
  const selected=self||g?.members.includes(i)
  const note=i===(g?.owner??s.me)?'Creator':locked?'Unfinished favor':''
  const name=`<span>${people[i]}${self?' (you)':''}${note?'<small>'+note+'</small>':''}</span>`
  if(self||!owner||locked)return '<div class="check fixedMember">'+portrait(i)+name+'</div>'
  return `<label class="check">${portrait(i)}${name}<input type="checkbox" name="member" value="${i}" ${selected?'checked':''}></label>`
 }
 const members=owner?[s.me,...people.map((_,i)=>i).filter(i=>i!==s.me)]:g.members
 const cannotLeave=g&&busyInGroup(s,id,s.me)
 dialog.innerHTML=`<div class="dialogtop"><h2 id="groupTitle">${g?'Group members':'New group'}</h2><button type="button" aria-label="Close group settings">×</button></div>
 <form>
 ${g?'<strong class="groupTitle">'+groupText(g.name)+'</strong>':'<label>Group name<input type="text" name="title" placeholder="e.g. Hostel mates" required maxlength="48" autocomplete="off"></label>'}
 <fieldset><legend>${owner?'Choose members':'Members'}</legend>${members.map(personRow).join('')}</fieldset>
 <small>${owner?'Demo profiles are added directly. Members can see previous group posts. Finish open favors before removing their poster or helper.':cannotLeave?'Finish your open or accepted favors before leaving.':'Leaving removes this group and its posts from your view.'}</small>
 <p role="alert"></p>
 ${owner?'<button class="primary">'+(g?'Save members':'Create group')+'</button>':cannotLeave?'':'<button type="button" class="leaveGroup secondary">Leave group</button>'}
 </form>`
 root.append(dialog)
 dialog.querySelector('.dialogtop button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 const form=dialog.querySelector('form')
 const error=form.querySelector('[role=alert]')
 if(owner)form.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(form),ids=data.getAll('member').map(Number)
  if(!g){
   const group=createGroup(s,data.get('title'),ids)
   if(!group){error.textContent='Enter a group name.';form.elements.namedItem('title').focus();return}
   dialog.close();go('Group',group.id,'Group created')
  }else{
   for(const i of g.members)if(busyInGroup(s,g.id,i))ids.push(i)
   if(!changeMembers(s,id,ids)){error.textContent='Check membership and unfinished favors.';return}
   dialog.close();go('Group',id,'Members updated')
  }
 }
 else {
  form.onsubmit=e=>e.preventDefault()
  const leave=form.querySelector('.leaveGroup')
  if(leave)leave.onclick=()=>{
   if(!leave.dataset.confirm){
    leave.dataset.confirm='yes'
    leave.textContent='Confirm leaving'
    error.textContent='The creator will need to add you again to rejoin.'
    return
   }
   if(!changeMembers(s,id,g.members.filter(i=>i!==s.me))){error.textContent='Check your unfinished favors.';return}
   dialog.close();go('Groups',null,'You left the group')
  }
 }
 dialog.showModal()
 ;(form.querySelector('input[type=text],input[type=checkbox]')||dialog.querySelector('button')).focus({preventScroll:true})
}
function audienceField(groupId){
 const fixed=groupFor(s,groupId)
 if(fixed)return `<div class="fixedAudience"><small>Posting to this group</small>
 <button type="button" class="vLink" onclick="go('Group',${fixed.id})">← ${groupText(fixed.name)}</button><input type="hidden" name="audience" value="${fixed.id}"></div>`
 const groups=myGroups(s)
 if(!groups.length)return ''
 return `<label>Post to<select name="audience">
 <option value="">Mutual friends</option>
 <optgroup label="My groups">${groups.map(g=>'<option value="'+g.id+'">'+groupText(g.name)+' · '+groupCount(g.members.length,'member')+'</option>').join('')}</optgroup></select></label>`
}
function updateAudience(form){
 const hint=form.querySelector('.audienceHint')
 if(!hint)return
 const g=groupFor(s,Number(form.elements.audience?.value))
 const near=form.elements.nearOnly.checked
 hint.textContent=g?(near?'Only nearby members of ':'Only members of ')+g.name+' can see this favor. Members within 1.5 km can accept.':
  (near?'Only mutual friends within 1.5 km can see and accept this favor.':'Mutual friends can see this favor and its pin until accepted. Only nearby friends can accept.')
}
