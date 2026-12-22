import{c as r,E as p}from"./index-DLaX82Jr.js";/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const t=[["path",{d:"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z",key:"hou9p0"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M16 10a4 4 0 0 1-8 0",key:"1ltviw"}]],o=r("ShoppingBag",t),i={getSuppliers:async(e={})=>await p.get("/suppliers",{params:e}),getSupplierById:async e=>await p.get(`/suppliers/${e}`),createSupplier:async e=>await p.post("/suppliers",e),updateSupplier:async(e,s)=>await p.put(`/suppliers/${e}`,s),deleteSupplier:async e=>await p.delete(`/suppliers/${e}`),getSupplierPurchases:async e=>await p.get(`/suppliers/${e}/purchases`)};export{o as S,i as s};
