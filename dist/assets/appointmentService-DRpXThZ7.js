import{c as o,E as t}from"./index-DLaX82Jr.js";/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const a=[["polygon",{points:"6 3 20 12 6 21 6 3",key:"1oa8hb"}]],r=o("Play",a),c={getAppointments:async(e={})=>await t.get("/appointments",{params:e}),getAppointmentById:async e=>await t.get(`/appointments/${e}`),createAppointment:async e=>await t.post("/appointments",e),updateAppointment:async(e,n)=>await t.put(`/appointments/${e}`,n),updateStatus:async(e,n)=>await t.patch(`/appointments/${e}/status`,{status:n}),cancelAppointment:async e=>await t.delete(`/appointments/${e}`),getCurrentToken:async(e={})=>await t.get("/tokens/current",{params:e}),callNextToken:async e=>await t.post("/tokens/next",{doctorId:e}),recallToken:async e=>await t.post("/tokens/recall",{doctorId:e})};export{r as P,c as a};
