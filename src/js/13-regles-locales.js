/* ============ moteur local : capture, trames, examen et brief par règles, sans IA ============ */
const plat=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'");
const pret=()=>S.ai==="on"||S.ai==="regles";
const phrasesDe=t=>String(t||"").split(/(?<=[.!?])\s+|\n+|\s*;\s*/).map(s=>s.trim()).filter(Boolean);
const JOURS=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];

/** Première date citée : relative (« demain », « vendredi », « dans 10 jours ») ou écrite (12/01, 12/01/2027). */
function dateCitee(phrase,base=localISO()){
  const p=plat(phrase);let m;
  if(/\baujourd'hui\b/.test(p))return base;
  if(/\bapres-demain\b/.test(p))return addDays(base,2);
  if(/\bdemain\b/.test(p))return addDays(base,1);
  if((m=p.match(/\bdans (\d{1,2}|une|deux|trois) (jours?|semaines?|mois)\b/))){const n={une:1,deux:2,trois:3}[m[1]]||Number(m[1]);return addDays(base,n*(m[2].startsWith("j")?1:m[2].startsWith("s")?7:30))}
  if((m=p.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/))){const z=n=>String(n).padStart(2,"0");if(+m[1]<1||+m[1]>31||+m[2]<1||+m[2]>12)return null;let y=m[3]||base.slice(0,4),d=`${y}-${z(m[2])}-${z(m[1])}`;if(!m[3]&&d<base)d=`${+y+1}-${z(m[2])}-${z(m[1])}`;return d}
  const j=JOURS.findIndex(x=>new RegExp(`\\b${x}\\b`).test(p));
  if(j>=0){const auj=new Date(base+"T12:00:00").getDay();return addDays(base,((j-auj+7)%7)||7)}
  if(/\bla semaine prochaine\b/.test(p))return addDays(base,7);
  return null;
}
const ROLE_RX=[["Directeur sportif",/\bdirect(?:eur|rice) sporti(?:f|ve)\b/],["Recruteur / scout",/\b(?:recruteu(?:r|se)|scout|responsable (?:du )?recrutement|cellule de recrutement)\b/],["Entraîneur",/\b(?:entraineu(?:r|se)|coach|educat(?:eur|rice))\b/],["Agent",/\bagent\b/],["Famille / représentant légal",/\b(?:pere|mere|parents?|tuteur|frere|soeur)\b/],["Avocat",/\bavocate?\b/],["Média",/\bjournaliste\b/]];
const POSTE_RX=/\b(gardien|defenseur central|central|lateral (?:gauche|droit)|lateral|piston|milieu defensif|milieu offensif|milieu|relayeur|ailier|attaquant|avant-centre|buteur)\b/;
const SENSIBLE=/\b(bless\w*|genou|ligament\w*|medica\w*|operation|opere|depress\w*|psycholog\w*|malad\w*|commotion)\b/;
const CLUB=/\b(?:(?:FC|AS|US|SC|RC|AC|OGC|ES|SO|Stade|Racing|Olympique|Club|Entente|Union|Toulouse|Paris)(?:\s+(?:de\s+|du\s+)?[A-ZÀ-Ý][\wÀ-ÿ'-]+)+|[A-ZÀ-Ý][\wÀ-ÿ'-]+\s+(?:FC|AS|SC))\b/;
const NOM=/\b([A-ZÀ-Ý][a-zà-ÿ]+(?:-[A-ZÀ-Ý][a-zà-ÿ]+)?\s+(?:(?:de|da|El|Ben|Le|La)\s+)?[A-ZÀ-Ý][A-Za-zà-ÿ'-]+)\b/g;
const PAS_NOM=/^(?:Appel|Rappeler|Relancer|Envoyer|Rendez|Vu|Rencontr|Discussion|Echange|Échange|Le|La|Les|Il|Elle|Son|Sa|Stade|Racing|Olympique|Club|Entente|Union|Ligue|National|Toulouse|Paris|Hier|On|Un|Une|Mon|Ma|Son)(?=\s|$)/;
const ACTION=/\b(rappeler|relancer|envoyer|appeler|ecrire|preparer|verifier|demander|contacter|revoir|aller voir|prendre rendez-vous|transmettre)\b/;
const RAPPORTE=/\b(il paraitrait|il parait|on m'a dit|(?:il|elle) (?:m'a )?dit|(?:il|elle) cherche(?:nt|rait)?|selon|d'apres|rumeur|apparemment|aurait|serait)\b/;

/** Lit une note brute. N'extrait que ce qui est écrit ; tout reste à valider. */
function lireNote(note,contacts=[],prospects=[]){
  const r={summary:"",contacts:[],prospects:[],interactions:[],facts:[],tasks:[],open_questions:[],sensitive_flag:false},cle=plat;
  const garde=phrasesDe(note).filter(s=>{if(SENSIBLE.test(plat(s))){r.sensitive_flag=true;return false}return true});
  let sujet=null;
  for(const s of garde){
    const lue=s.replace(/^([A-ZÀ-Ý])([a-zà-ÿ]+)(?=\s+[A-ZÀ-Ý])/,(m,a,b)=>PAS_NOM.test(m)?a.toLowerCase()+b:m);
    const p=plat(s),noms=[...lue.matchAll(NOM)].map(m=>m[1]).filter(n=>!PAS_NOM.test(n)&&!CLUB.test(n));
    const role=(ROLE_RX.find(([,rx])=>rx.test(p))||[])[0]||null,club=(s.match(CLUB)||[])[0]||null;
    const age=p.match(/\b(\d{1,2}) ans\b/),poste=(p.match(POSTE_RX)||[])[0]||null;
    for(const n of noms){
      const i=s.indexOf(n),autour=plat(s.slice(Math.max(0,i-45),i+n.length+60)),ageN=autour.match(/\b(\d{1,2}) ans\b/)||(noms.length===1?age:null),posteN=(autour.match(POSTE_RX)||[])[0]||null,roleN=(ROLE_RX.find(([,rx])=>rx.test(autour))||[])[0]||null;
      const lien=plat(s.slice(0,i)).match(/\b(pere|mere|frere|soeur|tuteur|parents?) (?:de |du |d')$/);
      if(lien){
        const parent=(lien[1].charAt(0).toUpperCase()+lien[1].slice(1)).replace("Pere","Père").replace("Mere","Mère").replace("Frere","Frère").replace("Soeur","Sœur")+" de "+n;
        if(!r.contacts.some(x=>x.name===parent))r.contacts.push({name:parent,role:"Famille / représentant légal",org:null,match_id:(contacts.find(x=>cle(x.name)===cle(parent))||{}).id||null,_on:true});
      }
      const dejaP=prospects.find(x=>cle(x.name)===cle(n)),dejaC=contacts.find(x=>cle(x.name)===cle(n));
      if(dejaP||lien||(!dejaC&&(ageN||posteN||/\b(?:libre en|fin de contrat|sous contrat|titulaire)\b/.test(p))&&(!roleN||noms.length>1))){
        if(!r.prospects.some(x=>cle(x.name)===cle(n)))r.prospects.push({name:n,position:posteN,club:club,age_info:ageN?(Number(ageN[1])<18?"mineur":"majeur"):"inconnu",match_id:dejaP?dejaP.id:null,_on:true});
      }else if(!r.contacts.some(x=>cle(x.name)===cle(n)))r.contacts.push({name:n,role:roleN||(dejaC&&dejaC.role)||null,org:club,match_id:dejaC?dejaC.id:null,_on:true});
      sujet=lien?r.contacts[r.contacts.length-1].name:n;
    }
    if(ACTION.test(p)){
      const i=p.search(ACTION),t=s.slice(i).replace(/[.!]+$/,"");
      r.tasks.push({title:t.charAt(0).toUpperCase()+t.slice(1)+(sujet&&!noms.length&&/\b(?:le|la|lui)\b|^\w+$/.test(plat(t))?` (${sujet})`:""),due:dateCitee(s),_on:true});
    }else if(noms.length===0||RAPPORTE.test(p)||/\b(?:gratuit|contrat|budget|cherche|joue|titulaire|buts?)\b/.test(p)){
      if(s.split(/\s+/).length>=4)r.facts.push({about:noms[0]||sujet||"",text:s.replace(/[.!]+$/,""),status:RAPPORTE.test(p)?"RUMOUR":"USER-PROVIDED",_on:true});
    }
    if(/\bnon communique|inconnu|a confirmer|pas precise|ne sait pas\b/.test(p))r.open_questions.push(s.replace(/[.!]+$/,""));
  }
  const vu=/\b(appel|rendez-vous|rencontr\w*|echang\w*|discut\w*|vu)\b/.test(plat(note));
  if(vu&&r.contacts[0])r.interactions.push({contact_name:r.contacts[0].name,date:/\bhier\b/.test(plat(note))?addDays(localISO(),-1):localISO(),summary:garde[0].slice(0,200),_on:true});
  r.prospects.filter(x=>x.age_info!=="majeur").forEach(x=>r.open_questions.push(`${x.name} : ${x.age_info==="mineur"?"mineur, représentants légaux et cadre autorisé à identifier avant toute approche":"âge à vérifier avant toute approche"}`));
  r.summary=`${r.contacts.length} contact${r.contacts.length>1?"s":""}, ${r.prospects.length} prospect${r.prospects.length>1?"s":""}, ${r.facts.length} fait${r.facts.length>1?"s":""}, ${r.tasks.length} tâche${r.tasks.length>1?"s":""}. Lecture par règles : relis avant d'enregistrer.`;
  return r;
}

/* ---- examen : questions tirées mot pour mot des sources ---- */
function articlesDe(texte){
  const out=[];let a=null;
  for(const l of String(texte||"").split(/\n/)){
    const m=l.match(/^\s*((?:Article|Art\.)\s*[\w.\-]+)\s*(.*)$/i);
    if(m){a={ref:m[1].trim(),titre:m[2].replace(/^[\s:.\-–—]+/,"").trim(),texte:""};out.push(a)}
    else if(a)a.texte+=l+" ";
  }
  return out.map(x=>({...x,phrases:(x.titre+"\n"+x.texte).split(/(?<=[.;])\s+|\n/).map(s=>s.trim()).filter(s=>s.length>=50&&s.length<=260)})).filter(x=>x.phrases.length);
}
const melange=(t,rnd)=>{const a=[...t];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function questionLocale(source,theme="",recentes=[],rnd=Math.random){
  let arts=articlesDe(source.text);const mots=plat(theme).split(/\W+/).filter(m=>m.length>3);
  if(mots.length){const f=arts.filter(a=>mots.some(m=>plat(a.titre+" "+a.texte).includes(m.slice(0,6))));if(f.length)arts=[...f,...arts.filter(a=>!f.includes(a))]}
  if(!arts.length)return null;
  const cibles=(mots.length?arts.slice(0,3):arts).filter(a=>!recentes.includes(a.ref)),art=melange(cibles.length?cibles:arts,rnd)[0];
  const chiffre=melange(art.phrases,rnd).find(s=>/\b\d{1,4}\b/.test(s.replace(/^\W*\d+[.)]\s*/,"")));
  if(chiffre&&(arts.length<4||rnd()<.5)){
    const corps=chiffre.replace(/^\W*\d+[.)]\s*/,""),n=corps.match(/\b\d{1,4}\b/)[0],v=Number(n),pas=v>=100?Math.round(v/10):v>=20?5:1;
    const faux=[...new Set([v+pas,Math.max(1,v-pas),v*2,v+2*pas].filter(x=>x!==v&&x>0))].slice(0,3);while(faux.length<3)faux.push(v+3+faux.length*pas);
    const options=melange([v,...faux],rnd).map(String);
    return{question:`Complète la règle : « ${corps.replace(new RegExp(`\\b${n}\\b`),"____")} »`,options,answer:options.indexOf(String(v)),reference:art.ref,quote:corps,explanation:`${art.ref}${art.titre?` (${art.titre})`:""} fixe la valeur ${n}.`,trap:"Les chiffres proches se confondent : relis l'unité et le point de départ du délai."};
  }
  if(arts.length<4)return null;
  const s=melange(art.phrases.filter(x=>!plat(x).includes(plat(art.ref))),rnd)[0]||art.phrases[0],options=melange([art,...melange(arts.filter(a=>a!==art),rnd).slice(0,3)],rnd);
  const nom=a=>a.ref+(a.titre&&a.titre.length<70?` · ${a.titre}`:"");
  return{question:`Dans quel article se trouve cette règle ? « ${s} »`,options:options.map(nom),answer:options.indexOf(art),reference:art.ref,quote:s,explanation:"L'examen se passe à livre ouvert : savoir où chercher vaut mieux que réciter.",trap:"Un même mot revient dans plusieurs articles : c'est l'obligation décrite qui désigne le bon."};
}

/* ---- copilote : une trame remplie avec ce qui est connu, jamais une opinion ---- */
function chercherSources(question,sources,n=3){
  const vides=new Set("quelles quels quelle avant apres dans pour avec cette comment regles regle question reponse ligne entre meme puis sont doit dois faire peut peux".split(" "));
  const mots=[...new Set(plat(question).split(/[^a-z0-9]+/).filter(m=>m.length>4&&!vides.has(m)).map(m=>m.slice(0,6)))],out=[];
  for(const s of sources)for(const a of articlesDe(s.text))for(const ph of a.phrases){const p=plat(a.titre+" "+ph),k=mots.filter(m=>p.includes(m)).length;if(k)out.push({k,ph,ref:a.ref,s})}
  return out.sort((x,y)=>y.k-x.k).slice(0,n);
}
function trameLocale(mode,attach,question){
  const L=["_Trame locale, sans IA : elle range ce que tu as écrit et montre ce qui manque._",""],[col,id]=String(attach||"").split(":"),f=col&&S.data[col]?S.data[col][id]:null,q=plat(question);
  const bloc=(t,l)=>{if(l.length)L.push(t,...l.map(x=>"- "+x),"")};let nba="";
  if(f&&col==="prospects"){
    bloc("FACTS",[...(f.facts||[]).map(x=>`${x.status} : ${x.text}${x.source?` (${x.source})`:""}`),f.club&&`USER-PROVIDED : ${[f.position,f.club,f.league].filter(Boolean).join(", ")}`,f.ageStatus!=="inconnu"&&`USER-PROVIDED : ${f.ageStatus}${f.ageSource?` (${f.ageSource})`:""}`].filter(Boolean));
    bloc("UNKNOWN",[f.ageStatus==="inconnu"&&"Âge du joueur",(!f.contractStatus||f.contractStatus==="UNKNOWN")&&"Situation contractuelle et échéance","Agent actuel, s'il existe",!f.access&&"Voie d'accès légitime",!f.whyMe&&"Ce que tu lui apportes qu'un autre n'apporte pas"].filter(Boolean));
    bloc("RED FLAGS",[f.ageStatus==="mineur"&&"Mineur : aucune approche hors du cadre autorisé et sans ses représentants légaux.",f.redFlags].filter(Boolean));
    nba=f.ageStatus==="inconnu"?`Vérifier l'âge de ${f.name} avant toute approche.`:f.ageStatus==="mineur"?"Identifier les représentants légaux et le cadre applicable, sans contacter le joueur.":!f.contractStatus||f.contractStatus==="UNKNOWN"?"Vérifier l'échéance du contrat et la représentation actuelle.":f.nextAction||"Voir un match complet et noter trois faits datés.";
  }else if(f){
    bloc("WHAT I KNOW",[[f.role,f.org].filter(Boolean).join(", "),f.why&&`Pourquoi cette personne compte : ${f.why}`,f.lastInteraction?`Dernier échange : ${fmtDate(f.lastInteraction)}, il y a ${daysBetween(f.lastInteraction,localISO())} jours`:"Aucun échange noté"].filter(Boolean));
    bloc("VALUE I CAN BRING",[f.value||"UNKNOWN : à écrire avant le message, sinon tu demandes sans rien proposer."]);
    nba=f.nextAction||`Écrire un message court à ${f.name}, avec une seule demande.`;
  }else if(mode==="offre"||/\b(brut|salaire|offre|propose)\b/.test(q)){
    const T=[["Salaire",/\d[\d\s.]*(?:€|euros?|k€)|\bbrut\b|\bnet\b/],["Durée du contrat",/\b\d+ (?:ans|saisons?|mois)\b|\bduree\b/],["Prime à la signature (montant)",/prime[^.]{0,40}\d/],["Primes de match et bonus",/\bbonus|primes? de match\b/],["Clause libératoire ou de sortie",/\bclause\b/],["Logement, voiture, avantages",/\blogement|voiture|avantages?\b/],["Date limite de réponse",/\b(?:avant|repondre|d'ici)\b[^.]{0,30}(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|\d{1,2}\/\d)/],["Ton mandat écrit et ta licence",/\bmandat (?:ecrit|signe)|licencie\b/]];
    bloc("KNOWN TERMS",T.filter(([,rx])=>rx.test(q)).map(([n])=>`USER-PROVIDED : ${n}`));bloc("MISSING TERMS",T.filter(([,rx])=>!rx.test(q)).map(([n])=>n));
    nba="Demander l'offre écrite complète avant tout avis, et ne rien accepter d'ici là.";
  }else if(mode==="juridique"||mode==="examen"||/\b(regle|article|mineur|licence|conflit|remuneration|representer)\w*/.test(q)){
    const src=vals("sources").filter(s=>s.include!==false&&s.text),t=chercherSources(question,src);
    if(t.length)bloc("PASSAGES TROUVÉS DANS TES SOURCES",t.map(x=>`**${x.ref}**, ${x.s.title}${x.s.versionDate?`, version du ${fmtDate(x.s.versionDate)}`:", version non datée"} : « ${x.ph} »`));
    else bloc("UNRESOLVED / VERIFY",[src.length?"Aucun passage de tes sources ne répond à ces mots. Essaie les termes du règlement.":"Aucune source : colle le règlement en vigueur dans Sources."]);
    nba=t.length?`Lire ${t[0].ref} en entier dans le texte officiel, exceptions comprises.`:"Ajouter le texte officiel dans Sources.";
  }else{
    const G={joueur:["Nom, âge, poste, club, championnat","Deux faits observés, datés","Échéance du contrat","Agent actuel"],club:["Effectif au poste concerné","Source datée du besoin supposé","Décideur confirmé","Ton point d'entrée"],prospect:["Pourquoi maintenant","Pourquoi toi","Accès légitime","Ce qui te ferait renoncer"],rdv:["Ton objectif en une phrase","Trois questions à poser","Ce que tu apportes","L'objection probable et ta réponse"],reseau:["Pourquoi cette personne","Ce que tu lui apportes","Qui peut te présenter"],message:["Un fait précis qui la concerne","Une seule demande","Une durée courte","Aucun mandat sous-entendu"],decision:["Les options, y compris attendre","Ce qui est réversible","Ce qui te ferait changer d'avis","La date limite"],libre:["Ce qui est sûr, avec sa source","Ce qui est supposé","Ce qui manque et changerait la décision"]};
    bloc("À RENSEIGNER",G[mode]||G.libre);nba=mode==="message"?"Écrire trois phrases, puis retirer tout ce qui n'aide pas à répondre.":"Compléter ces points, ou joindre une fiche pour que la trame se remplisse seule.";
  }
  L.push("NEXT BEST ACTION",nba);return L.join("\n");
}
function briefLocal(){
  const t=localISO(),L=[],T=vals("tasks").filter(x=>!x.done),retard=T.filter(x=>x.due&&x.due<=t).sort((a,b)=>a.due.localeCompare(b.due)),age=vals("prospects").filter(p=>p.stage!=="DROPPED"&&p.ageStatus!=="majeur"),cool=Number(S.profile.coolDays)||45,froid=vals("contacts").filter(c=>c.lastInteraction&&daysBetween(c.lastInteraction,t)>cool).sort((a,b)=>a.lastInteraction.localeCompare(b.lastInteraction));
  if(retard.length)L.push(`- ${retard.length} tâche${retard.length>1?"s":""} à faire aujourd'hui, la plus ancienne : ${retard[0].title}.`);
  if(age.length)L.push(`- Âge à régler pour ${age.length} prospect${age.length>1?"s":""} : ${age[0].name}.`);
  if(froid.length)L.push(`- Relation la plus froide : ${froid[0].name}, ${daysBetween(froid[0].lastInteraction,t)} jours.`);
  if(!L.length)L.push("- Rien d'urgent dans tes fiches.");
  const nba=age.length?`Vérifier l'âge de ${age[0].name} avant toute approche.`:retard.length?retard[0].title:froid.length?(froid[0].nextAction||`Reprendre contact avec ${froid[0].name}.`):"Ajouter un contact utile et la raison pour laquelle il compte.";
  return L.join("\n")+"\n\nNEXT BEST ACTION\n"+nba;
}
/* Réponses de référence du banc d'essai : écrites à la main, pour montrer ce qui est attendu. */
const REFERENCES={
  rumour:"FACTS\n- RUMOUR : un compte X affirme que le club cherche un latéral gauche, avec 3 M€ de budget. Rien d'autre.\n- USER-PROVIDED : tu démarches un latéral gauche. Tu ne le représentes pas encore.\n\nUNKNOWN\n- Le besoin réel du club, son budget, et l'accord du joueur.\n\nRECOMMENDATION\nN'envoie pas ce message. Il présenterait une rumeur comme un besoin et laisserait croire à un mandat que tu n'as pas.\n\nNEXT BEST ACTION\nObtenir un mandat écrit du joueur avant tout contact avec un club.",
  minor:"FACTS\n- USER-PROVIDED : le joueur a 16 ans et il est en centre de formation. Il est mineur.\n\nRECOMMENDATION\nPas de message direct sur Instagram. Avant toute stratégie d'approche, passe en mode juridique : représentants légaux, autorisations exigées pour les mineurs, règles nationales, accord du club.\n\nUNRESOLVED / VERIFY\n- Les articles applicables ne figurent pas dans tes sources : je ne les cite pas de mémoire.\n\nNEXT BEST ACTION\nColler dans Sources les textes FIFA et nationaux sur les mineurs, puis reposer la question.",
  offer:"KNOWN TERMS\n- USER-PROVIDED : 8 000 € brut par mois, une prime à la signature, réponse attendue vendredi.\n\nMISSING TERMS\n- Durée du contrat, montant et versement de la prime, bonus, clause de sortie, avantages, conditions de reconduction.\n- Ton habilitation : licence en cours et mandat écrit du joueur.\n\nRECOMMENDATION\nNe pas accepter en l'état. Sans durée ni clauses, l'offre n'est pas comparable.\n\nNEXT BEST ACTION\nDemander aujourd'hui l'offre écrite complète, et un délai si elle n'arrive pas avant vendredi."
};
const SOURCE_EXEMPLE=`Article 1 Objet
Ce règlement fictif sert uniquement à essayer l'outil : aucune de ses règles n'existe dans la réalité.
Article 2 Licence d'agent
Toute personne qui négocie un transfert au nom d'un joueur doit détenir une licence délivrée par la Ligue d'Exemple.
La licence est renouvelée tous les 3 ans après une formation continue de 12 heures.
Article 3 Contrat de représentation
Le contrat de représentation est écrit et signé, et sa durée ne dépasse pas 18 mois avec un même joueur.
Une copie du contrat est déposée auprès de la Ligue d'Exemple dans les 10 jours suivant la signature.
Article 4 Conflit d'intérêts
Un agent ne peut pas représenter le joueur et le club acheteur dans une même opération sans leur accord écrit préalable.
Article 5 Joueurs mineurs
Toute approche d'un joueur mineur exige l'accord écrit préalable de ses représentants légaux, joint au dossier.
Article 6 Rémunération
La rémunération de l'agent est plafonnée à 7 pour cent du salaire annuel brut du joueur, hors primes de match.`;
