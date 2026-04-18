(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))r(a);new MutationObserver(a=>{for(const s of a)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&r(o)}).observe(document,{childList:!0,subtree:!0});function n(a){const s={};return a.integrity&&(s.integrity=a.integrity),a.referrerPolicy&&(s.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?s.credentials="include":a.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(a){if(a.ep)return;a.ep=!0;const s=n(a);fetch(a.href,s)}})();let U=0;function G(){return U+=1,{id:`node-${U}`,name:"",children:[]}}function B(e,t){const n=t.trim();if(!n)return;const r=n.lastIndexOf(":");if(r>-1){e.name=n.slice(0,r).trim();const a=Number.parseFloat(n.slice(r+1));Number.isNaN(a)||(e.length=a);return}e.name=n}function D(e){const t=e.trim();if(!t)throw new Error("Newick input is empty.");U=0;const n=G();let r=n;const a=[];let s="";for(const o of t)switch(o){case"(":if(s.trim())throw new Error("Unexpected label before an opening parenthesis.");const c=G();r.children.push(c),a.push(r),r=c;break;case",":{B(r,s),s="";const u=a.at(-1);if(!u)throw new Error("Unexpected comma in Newick input.");const l=G();u.children.push(l),r=l;break}case")":{B(r,s),s="";const u=a.pop();if(!u)throw new Error("Unexpected closing parenthesis in Newick input.");r=u;break}case";":B(r,s),s="";break;default:s+=o;break}if(a.length>0)throw new Error("Unbalanced parentheses in Newick input.");return s.trim()&&B(r,s),n.children.length===1&&!n.name?n.children[0]:n}function z(e){return e.children.length===0?[e]:e.children.flatMap(t=>z(t))}function se(e,t=0){return e.children.length===0?t:Math.max(...e.children.map(n=>se(n,t+1)))}function X(e){const t=n=>{const r=n.children.length>0?`(${n.children.map(o=>t(o)).join(",")})`:"",a=n.name??"",s=typeof n.length=="number"?`:${n.length}`:"";return`${r}${a}${s}`};return`${t(e)};`}const Ue="http://www.w3.org/2000/svg";function K(e){return e.trim().toLowerCase()}function Ve(e,t){let n=e,r=!0;for(;r;){r=!1;for(const a of t)if(a&&n.startsWith(a)){n=n.slice(a.length),r=!0;break}}return n}function J(e){const t=e.map(n=>K(n)).filter(Boolean).sort((n,r)=>r.length-n.length);return n=>Ve(K(n),t)}function ie(e,t){const n=new Map;for(const r of e.split(/\r?\n/)){const a=r.trim();if(!a||a.startsWith("#"))continue;const s=a.split(/\s*(?:=>|=|,|\t)\s*/).filter(Boolean);s.length<2||n.set(t.left(s[0]),t.right(s[1]))}return n}function C(e){return{id:e.id,name:e.name,length:e.length,children:e.children.map(t=>C(t))}}function Q(e,t){e.id=t.id,e.name=t.name,typeof t.length=="number"?e.length=t.length:delete e.length,e.children=t.children.map(n=>C(n))}function w(e,t){return z(e).map(n=>t(n.name||n.id))}function T(e){return new Map(e.map((t,n)=>[t,n]))}function Z(e){const t=[...e].sort((r,a)=>r-a),n=Math.floor(t.length/2);return t.length%2===0?(t[n-1]+t[n])/2:t[n]}function O(e,t,n,r){const a=ie(n,r),s=new Set(t),o=new Map,c=new Map;return e.forEach(u=>{const l=a.get(u)??u;if(!s.has(l))return;o.set(u,l);const p=c.get(l)??[];p.push(u),c.set(l,p)}),{leftToRight:o,rightToLeft:c}}function V(e,t,n){const r=e.flatMap((a,s)=>{const o=n.get(a),c=o?t.get(o):void 0;return c===void 0?[]:[{leftY:s,rightY:c}]});return oe(r)}function je(e,t,n,r,a){const s=e.flatMap(c=>{if(t==="left"){const l=a.leftToRight.get(c),p=l?r.get(l):void 0;return p===void 0?[]:[p]}return(a.rightToLeft.get(c)??[]).flatMap(l=>{const p=r.get(l);return p===void 0?[]:[p]})});if(s.length>0)return Z(s);const o=e.flatMap(c=>{const u=n.get(c);return u===void 0?[]:[u]});return o.length>0?Z(o):Number.POSITIVE_INFINITY}function j(e,t,n,r,a,s){if(e.children.length===0)return{changed:!1,leafLabels:[n(e.name||e.id)]};const o=e.children.map((l,p)=>{const m=j(l,t,n,r,a,s);return{child:l,originalIndex:p,leafLabels:m.leafLabels,score:je(m.leafLabels,t,r,a,s),changed:m.changed}}),c=[...o].sort((l,p)=>l.score-p.score||l.originalIndex-p.originalIndex),u=c.some((l,p)=>l.originalIndex!==p);return e.children=c.map(l=>l.child),{changed:u||o.some(l=>l.changed),leafLabels:c.flatMap(l=>l.leafLabels)}}function We(e,t,n,r){const a=w(e,r.left),s=w(t,r.right),o=O(a,s,n,r),c=V(a,T(s),o.leftToRight);let u=c,l=C(e),p=C(t);for(let m=0;m<8;m+=1){const x=w(e,r.left),y=w(t,r.right),d=O(x,y,n,r),L=j(e,"left",r.left,T(x),T(y),d).changed,b=w(e,r.left),S=j(t,"right",r.right,T(y),T(b),O(b,y,n,r)).changed,h=w(t,r.right),M=V(b,T(h),O(b,h,n,r).leftToRight);if(M<u&&(u=M,l=C(e),p=C(t)),!L&&!S)break}return Q(e,l),Q(t,p),{baselineCrossings:c,optimized:u<c}}function v(e){return document.createElementNS(Ue,e)}function ee(e,t,n,r,a,s){const o=v("line");o.setAttribute("x1",t.toFixed(2)),o.setAttribute("y1",n.toFixed(2)),o.setAttribute("x2",r.toFixed(2)),o.setAttribute("y2",a.toFixed(2)),o.setAttribute("class",s),e.append(o)}function Ye(e,t,n,r,a,s){const o=v("text");o.setAttribute("x",t.toFixed(2)),o.setAttribute("y",n.toFixed(2)),o.setAttribute("class",a),o.setAttribute("text-anchor",s),o.textContent=r,e.append(o)}function te(e,t,n,r,a,s){const o=v("g");o.setAttribute("class","glass-label");const c=v("text");c.setAttribute("x",t.toFixed(2)),c.setAttribute("y",n.toFixed(2)),c.setAttribute("class",a),c.setAttribute("text-anchor",s),c.textContent=r,o.append(c),e.append(o);const u=c.getBBox(),l=v("rect");l.setAttribute("x",(u.x-12).toFixed(2)),l.setAttribute("y",(u.y-6).toFixed(2)),l.setAttribute("width",(u.width+24).toFixed(2)),l.setAttribute("height",(u.height+12).toFixed(2)),l.setAttribute("rx","12"),l.setAttribute("ry","12"),l.setAttribute("class","glass-label-bg"),o.insertBefore(l,c)}function ne(e,t,n,r,a,s,o){let c=0;const u=Math.max(se(e),1),l=Math.abs(r-n),p=(d,L)=>{const b=d.children.map(f=>p(f,L+1)),S=L/u,h=t==="left"?n+l*S:n-l*S;if(b.length===0){const f=a+c*s;return c+=1,{node:d,x:h,y:f,children:b}}const M=b.reduce((f,I)=>f+I.y,0)/b.length;return{node:d,x:h,y:M,children:b}},m=p(e,0),x=[],y=d=>{if(d.children.length===0){x.push({label:d.node.name||d.node.id,normalizedLabel:o(d.node.name||d.node.id),x:d.x,y:d.y});return}d.children.forEach(y)};return y(m),{root:m,leaves:x}}function W(e,t,n,r){if(t.children.length>0){const a=t.children.map(s=>s.y);ee(e,t.x,Math.min(...a),t.x,Math.max(...a),"branch-line");for(const s of t.children)ee(e,t.x,s.y,s.x,s.y,"branch-line"),W(e,s,n,r);if(r&&t.node.name){const s=n==="left"?-10:10;te(e,t.x+s,t.y-6,t.node.name,"internal-label",n==="left"?"end":"start")}}else{const a=n==="left"?-10:10;te(e,t.x+a,t.y+4,t.node.name||t.node.id,"leaf-label",n==="left"?"end":"start")}}function oe(e){const t=[...e].sort((r,a)=>r.leftY-a.leftY);let n=0;for(let r=0;r<t.length;r+=1)for(let a=r+1;a<t.length;a+=1)t[r].rightY>t[a].rightY&&(n+=1);return n}function _e(e,t,n,r,a){e.replaceChildren();const s=z(t).length,o=z(n).length,c=Math.max(s,o,1),u=36,l=36,p=a.treeWidth,m=Math.max(180,Math.round(p*.9)),x=u*2+p*2+m,y=l*2+Math.max(c-1,1)*a.leafGap,d=u,L=u+p,b=x-u,S=x-u-p,h={left:J(a.leftStripPrefixes),right:J(a.rightStripPrefixes)},M=a.autoOptimizeOrder?We(t,n,r,h):{baselineCrossings:V(w(t,h.left),T(w(n,h.right)),O(w(t,h.left),w(n,h.right),r,h).leftToRight),optimized:!1};e.setAttribute("viewBox",`0 0 ${x} ${y}`),e.setAttribute("role","img"),e.setAttribute("aria-label","Tanglegram comparing two phylogenetic trees");const f=v("rect");f.setAttribute("x","0"),f.setAttribute("y","0"),f.setAttribute("width",x.toString()),f.setAttribute("height",y.toString()),f.setAttribute("rx","18"),f.setAttribute("class","chart-bg"),e.append(f);const I=v("rect");I.setAttribute("x",L.toString()),I.setAttribute("y","0"),I.setAttribute("width",(S-L).toString()),I.setAttribute("height",y.toString()),I.setAttribute("class","connector-band"),e.append(I);const $=ne(t,"left",d,L,l,a.leafGap,h.left),q=ne(n,"right",b,S,l,a.leafGap,h.right),N=v("g");N.setAttribute("class","branches"),e.append(N);const P=v("g");P.setAttribute("class","connectors"),e.append(P),W(N,$.root,"left",a.showInternalLabels),W(N,q.root,"right",a.showInternalLabels);const Re=ie(r,h),Be=new Map(q.leaves.map(g=>[g.normalizedLabel,g])),F=[],Y=new Set,_=[];$.leaves.forEach((g,$e)=>{const qe=Re.get(g.normalizedLabel)??g.normalizedLabel,A=Be.get(qe);if(!A){_.push(g.label);return}Y.add(A.normalizedLabel),F.push({leftY:g.y,rightY:A.y});const R=v("path"),Pe=S-L,H=Math.max(50,Pe*.35),Fe=[`M ${g.x} ${g.y}`,`C ${g.x+H} ${g.y},`,`${A.x-H} ${A.y},`,`${A.x} ${A.y}`].join(" "),Ge=Math.round($e/Math.max($.leaves.length,1)*300+20);R.setAttribute("d",Fe),R.setAttribute("class","connector-line"),R.style.stroke=`hsla(${Ge}, 82%, 58%, ${a.connectorOpacity})`,P.append(R)});const ze=q.leaves.filter(g=>!Y.has(g.normalizedLabel)).map(g=>g.label);return Ye(e,x/2,24,"Shared taxa","band-title","middle"),{leftLeaves:s,rightLeaves:o,matched:F.length,unmatchedLeft:_,unmatchedRight:ze,crossings:oe(F),baselineCrossings:M.baselineCrossings,optimized:M.optimized}}const He="((Human,Chimpanzee)Primates,(Mouse,Rat)Rodents)Mammals;",De="((Chimpanzee,Human)Hominini,(Rat,Mouse)Murinae)Placentalia;",Xe=`# Optional mappings when labels differ
# left_label = right_label
`,le=document.querySelector("#app");if(!le)throw new Error("App container was not found.");le.innerHTML=`
  <main class="shell">
    <section class="hero">
      <div>
        <p class="eyebrow">Static TypeScript app</p>
        <h1>Tangled</h1>
        <p class="hero-copy">
          Build tanglegrams in the browser by pasting two Newick trees and mapping shared taxa.
          The chart updates with matched leaves, connector crossings, and SVG export.
        </p>
      </div>
      <div class="hero-card">
        <div class="metric"><span>Use case</span><strong>Phylogeny comparison</strong></div>
        <div class="metric"><span>Input</span><strong>Newick + optional taxa map</strong></div>
        <div class="metric"><span>Output</span><strong>Responsive SVG tanglegram</strong></div>
      </div>
    </section>

    <section class="workspace">
      <aside class="controls">
        <div class="panel">
          <div class="panel-head">
            <h2>Inputs</h2>
            <button id="sample-button" class="button ghost" type="button">Load sample</button>
          </div>

          <label class="field">
            <span>Left phylogeny</span>
            <textarea id="left-tree" spellcheck="false"></textarea>
          </label>

          <label class="field">
            <span>Right phylogeny</span>
            <textarea id="right-tree" spellcheck="false"></textarea>
          </label>

          <label class="field">
            <span>Taxa mapping</span>
            <textarea id="mapping" spellcheck="false"></textarea>
          </label>

          <div class="field-grid">
            <label class="field">
              <span>Strip left prefixes</span>
              <input
                id="left-prefixes"
                type="text"
                placeholder="Optional, comma-separated"
                spellcheck="false"
              />
            </label>

            <label class="field">
              <span>Strip right prefixes</span>
              <input
                id="right-prefixes"
                type="text"
                placeholder="e.g. SV1_pop1_"
                spellcheck="false"
              />
            </label>
          </div>

          <p class="field-help">
            Strip prefixes before matching taxa labels, for example matching H10 to SV1_pop1_H10.
          </p>

          <div class="button-row">
            <button id="render-button" class="button primary" type="button">Render tanglegram</button>
            <button id="swap-button" class="button ghost" type="button">Swap trees</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Layout</h2>
            <div class="panel-actions">
              <button id="export-tree-button" class="button ghost" type="button">Export trees</button>
              <button id="export-button" class="button ghost" type="button">Export SVG</button>
            </div>
          </div>

          <label class="range-field">
            <span>Leaf spacing <output id="leaf-gap-value">42</output></span>
            <input id="leaf-gap" type="range" min="24" max="72" value="42" />
          </label>

          <label class="range-field">
            <span>Tree width <output id="tree-width-value">280</output></span>
            <input id="tree-width" type="range" min="180" max="420" value="280" />
          </label>

          <label class="range-field">
            <span>Connector opacity <output id="connector-opacity-value">0.6</output></span>
            <input id="connector-opacity" type="range" min="0.2" max="1" step="0.05" value="0.6" />
          </label>

          <label class="checkbox-field">
            <input id="show-internal-labels" type="checkbox" />
            <span>Show internal node labels</span>
          </label>

          <label class="checkbox-field">
            <input id="auto-optimize-order" type="checkbox" checked />
            <span>Auto-optimize tip order</span>
          </label>
        </div>
      </aside>

      <section class="viewer">
        <div class="panel status-panel">
          <div class="panel-head">
            <h2>Summary</h2>
          </div>
          <div id="summary-grid" class="summary-grid"></div>
          <p id="status-message" class="status-message" aria-live="polite"></p>
          <p id="warning-message" class="warning-message" aria-live="polite"></p>
        </div>

        <div class="panel chart-panel">
          <svg id="chart" class="chart"></svg>
        </div>
      </section>
    </section>
  </main>
`;const ce=document.querySelector("#left-tree"),ue=document.querySelector("#right-tree"),pe=document.querySelector("#mapping"),de=document.querySelector("#render-button"),he=document.querySelector("#sample-button"),ge=document.querySelector("#swap-button"),fe=document.querySelector("#export-button"),be=document.querySelector("#export-tree-button"),me=document.querySelector("#chart"),xe=document.querySelector("#summary-grid"),ye=document.querySelector("#status-message"),we=document.querySelector("#warning-message"),ve=document.querySelector("#left-prefixes"),Le=document.querySelector("#right-prefixes"),Se=document.querySelector("#leaf-gap"),Ie=document.querySelector("#tree-width"),ke=document.querySelector("#connector-opacity"),Me=document.querySelector("#show-internal-labels"),Ae=document.querySelector("#auto-optimize-order"),Te=document.querySelector("#leaf-gap-value"),Ce=document.querySelector("#tree-width-value"),Oe=document.querySelector("#connector-opacity-value");if(!ce||!ue||!pe||!de||!he||!ge||!fe||!be||!me||!xe||!ye||!we||!ve||!Le||!Se||!Ie||!ke||!Me||!Ae||!Te||!Ce||!Oe)throw new Error("The UI could not be initialized.");const i={leftTreeInput:ce,rightTreeInput:ue,mappingInput:pe,renderButton:de,sampleButton:he,swapButton:ge,exportButton:fe,exportTreeButton:be,chart:me,summaryGrid:xe,statusMessage:ye,warningMessage:we,leftPrefixesInput:ve,rightPrefixesInput:Le,leafGapInput:Se,treeWidthInput:Ie,connectorOpacityInput:ke,internalLabelsInput:Me,autoOptimizeInput:Ae,leafGapValue:Te,treeWidthValue:Ce,connectorOpacityValue:Oe};let E=null;function Ee(){i.leftTreeInput.value=He,i.rightTreeInput.value=De,i.mappingInput.value=Xe,i.leftPrefixesInput.value="",i.rightPrefixesInput.value=""}function re(e){return e.split(/[,\n]/).map(t=>t.trim()).filter(Boolean)}function Ne(){i.leafGapValue.value=i.leafGapInput.value,i.treeWidthValue.value=i.treeWidthInput.value,i.connectorOpacityValue.value=Number.parseFloat(i.connectorOpacityInput.value).toFixed(2)}function ae(e){i.summaryGrid.innerHTML=e.map(t=>`
        <article class="summary-card">
          <span>${t.label}</span>
          <strong>${t.value}</strong>
        </article>
      `).join("")}function k(){try{Ne();const e=D(i.leftTreeInput.value),t=D(i.rightTreeInput.value),n=_e(i.chart,e,t,i.mappingInput.value,{leafGap:Number.parseInt(i.leafGapInput.value,10),treeWidth:Number.parseInt(i.treeWidthInput.value,10),connectorOpacity:Number.parseFloat(i.connectorOpacityInput.value),showInternalLabels:i.internalLabelsInput.checked,autoOptimizeOrder:i.autoOptimizeInput.checked,leftStripPrefixes:re(i.leftPrefixesInput.value),rightStripPrefixes:re(i.rightPrefixesInput.value)});E={leftRoot:e,rightRoot:t},ae([{label:"Left taxa",value:n.leftLeaves.toString()},{label:"Right taxa",value:n.rightLeaves.toString()},{label:"Matched taxa",value:n.matched.toString()},{label:"Connector crossings",value:n.crossings.toString()}]),n.optimized?i.statusMessage.textContent=`Rendered successfully. Tip order optimized from ${n.baselineCrossings} to ${n.crossings} crossings.`:i.autoOptimizeInput.checked?i.statusMessage.textContent=`Rendered successfully. Tip order search found no better arrangement than ${n.crossings} crossings.`:i.statusMessage.textContent="Rendered successfully.";const r=[];n.unmatchedLeft.length>0&&r.push(`Unmatched left taxa: ${n.unmatchedLeft.join(", ")}`),n.unmatchedRight.length>0&&r.push(`Unmatched right taxa: ${n.unmatchedRight.join(", ")}`),i.warningMessage.textContent=r.join(" • ")}catch(e){const t=e instanceof Error?e.message:"Unknown rendering error.";E=null,i.statusMessage.textContent=t,i.warningMessage.textContent="",i.chart.replaceChildren(),ae([{label:"Left taxa",value:"—"},{label:"Right taxa",value:"—"},{label:"Matched taxa",value:"—"},{label:"Connector crossings",value:"—"}])}}function Ke(e,t){let n;return()=>{window.clearTimeout(n),n=window.setTimeout(()=>e(),t)}}function Je(e){const t=e.cloneNode(!0),n=e.viewBox.baseVal,r=n&&n.width>0?n.width:e.getBoundingClientRect().width,a=n&&n.height>0?n.height:e.getBoundingClientRect().height,s=`
    .chart-bg { fill: rgba(4, 8, 20, 0.9); }
    .connector-band { fill: rgba(255, 255, 255, 0.02); }
    .branch-line { stroke: rgba(237, 242, 255, 0.78); stroke-width: 2; stroke-linecap: round; fill: none; }
    .connector-line { fill: none; stroke-width: 2.5; stroke-linecap: round; }
    .glass-label-bg {
      fill: rgba(14, 18, 34, 0.82);
      stroke: rgba(255, 255, 255, 0.22);
      stroke-width: 1;
      filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.28));
    }
    .leaf-label {
      fill: #f4f7ff;
      font-size: 13px;
      font-weight: 600;
      paint-order: stroke fill;
      stroke: rgba(8, 10, 20, 0.9);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .internal-label {
      fill: #8ca1de;
      font-size: 11px;
      font-weight: 600;
      paint-order: stroke fill;
      stroke: rgba(8, 10, 20, 0.88);
      stroke-width: 2.5px;
      stroke-linejoin: round;
    }
    .band-title { fill: #8ca1de; font-size: 12px; letter-spacing: 0.12em; }
    text {
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
  `;t.setAttribute("xmlns","http://www.w3.org/2000/svg"),t.setAttribute("xmlns:xlink","http://www.w3.org/1999/xlink"),t.setAttribute("width",r.toString()),t.setAttribute("height",a.toString()),t.setAttribute("preserveAspectRatio","xMidYMid meet");const o=document.createElementNS("http://www.w3.org/2000/svg","style");return o.textContent=s,t.insertBefore(o,t.firstChild),t}function Qe(){const e=Je(i.chart),n=new XMLSerializer().serializeToString(e),r=new Blob([n],{type:"image/svg+xml;charset=utf-8"}),a=URL.createObjectURL(r),s=document.createElement("a");s.href=a,s.download="tanglegram.svg",s.click(),URL.revokeObjectURL(a)}function Ze(){if(!E){i.statusMessage.textContent="Render a tanglegram before exporting trees.";return}const e=["# Left tree",X(E.leftRoot),"","# Right tree",X(E.rightRoot),""].join(`
`),t=new Blob([e],{type:"text/plain;charset=utf-8"}),n=URL.createObjectURL(t),r=document.createElement("a");r.href=n,r.download="tanglegram-trees.txt",r.click(),URL.revokeObjectURL(n)}const et=Ke(k,300);Ee();Ne();k();i.renderButton.addEventListener("click",k);i.sampleButton.addEventListener("click",()=>{Ee(),k()});i.swapButton.addEventListener("click",()=>{const e=i.leftTreeInput.value;i.leftTreeInput.value=i.rightTreeInput.value,i.rightTreeInput.value=e,k()});i.exportButton.addEventListener("click",Qe);i.exportTreeButton.addEventListener("click",Ze);[i.leftTreeInput,i.rightTreeInput,i.mappingInput,i.leftPrefixesInput,i.rightPrefixesInput].forEach(e=>{e.addEventListener("input",et)});[i.leafGapInput,i.treeWidthInput,i.connectorOpacityInput].forEach(e=>{e.addEventListener("input",k)});i.internalLabelsInput.addEventListener("change",k);i.autoOptimizeInput.addEventListener("change",k);
