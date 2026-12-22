import{c as x,j as s,a as i,D as m}from"./index-DLaX82Jr.js";import{C as d}from"./chevron-left-BXyz2KuX.js";/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=[["path",{d:"m11 17-5-5 5-5",key:"13zhaf"}],["path",{d:"m18 17-5-5 5-5",key:"h8a8et"}]],r=x("ChevronsLeft",h);/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=[["path",{d:"m6 17 5-5-5-5",key:"xnjwq"}],["path",{d:"m13 17 5-5-5-5",key:"17xmmf"}]],j=x("ChevronsRight",p),v=({currentPage:e=1,totalPages:t=1,onPageChange:a,totalItems:l=0,itemsPerPage:n=10})=>{const o=(e-1)*n+1,c=Math.min(e*n,l);return s.jsxs("div",{className:"flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-3",children:[l>0?s.jsxs("p",{className:"text-xs text-slate-500 dark:text-slate-400",children:["Showing ",s.jsx("span",{className:"font-semibold text-slate-900 dark:text-slate-100",children:o})," to"," ",s.jsx("span",{className:"font-semibold text-slate-900 dark:text-slate-100",children:c})," of"," ",s.jsx("span",{className:"font-semibold text-slate-900 dark:text-slate-100",children:l})," results"]}):s.jsx("div",{}),s.jsxs("div",{className:"flex items-center gap-1",children:[s.jsx(i,{variant:"outline",size:"sm",onClick:()=>a(1),isDisabled:e<=1,className:"p-1.5",title:"First Page",children:s.jsx(r,{className:"w-4 h-4"})}),s.jsx(i,{variant:"outline",size:"sm",onClick:()=>a(e-1),isDisabled:e<=1,className:"p-1.5",title:"Previous Page",children:s.jsx(d,{className:"w-4 h-4"})}),s.jsxs("span",{className:"px-3 text-xs font-medium text-slate-600 dark:text-slate-400",children:["Page ",e," of ",t||1]}),s.jsx(i,{variant:"outline",size:"sm",onClick:()=>a(e+1),isDisabled:e>=t,className:"p-1.5",title:"Next Page",children:s.jsx(m,{className:"w-4 h-4"})}),s.jsx(i,{variant:"outline",size:"sm",onClick:()=>a(t),isDisabled:e>=t,className:"p-1.5",title:"Last Page",children:s.jsx(j,{className:"w-4 h-4"})})]})]})};export{v as P};
