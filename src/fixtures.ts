import type { Fixture } from './model.ts';

export const fixtures: Fixture[] = [
  {
    id: 'baseline',
    title: 'Visible control',
    summary: 'A native button has a visible label and an exact role match.',
    html: '<main><h1>Account</h1><button id="save">Save changes</button></main>',
    probes: [{role:'button',name:'Save changes'},{role:'heading',name:'Account'}]
  },
  {
    id: 'hidden-wrapper',
    title: 'ARIA-hidden wrapper',
    summary: 'The button is visually present, but its wrapper removes it from the accessibility tree.',
    html: '<main><h1>Checkout</h1><div aria-hidden="true"><button id="pay">Confirm order</button></div><button id="cancel">Cancel</button></main>',
    probes: [{role:'button',name:'Confirm order'},{role:'button',name:'Cancel'}]
  },
  {
    id:'named-dialog',
    title:'Labelled dialog',
    summary:'The visible heading names the dialog through aria-labelledby. Compare how the two snapshots represent the name.',
    html:'<main><div role="dialog" aria-labelledby="dialog-title" id="dialog"><h2 id="dialog-title">Edit profile</h2><button id="done">Done</button></div></main>',
    probes:[{role:'dialog',name:'Edit profile'},{role:'heading',name:'Edit profile'}]
  },
  {
    id:'decorative-text',
    title:'Decorative button text',
    summary:'The button contains an aria-hidden symbol. DOM text and the accessible name need not be identical.',
    html:'<main><button id="download"><span aria-hidden="true">↓</span> Download</button></main>',
    probes:[{role:'button',name:'Download'},{role:'button',name:'↓ Download'}]
  },
  {
    id:'ambiguous',
    title:'Repeated names',
    summary:'Two controls share a name. Finding a role name does not guarantee a unique target.',
    html:'<main><section><h2>Invoice A</h2><button id="a">Edit</button></section><section><h2>Invoice B</h2><button id="b">Edit</button></section></main>',
    probes:[{role:'button',name:'Edit'}]
  },
  {
    id:'named-table',
    title:'Captioned table',
    summary:'A table can derive its accessible name from a visible caption; an AI-optimized snapshot may represent it differently.',
    html:'<main><table id="orders"><caption>Pending orders</caption><thead><tr><th>Order</th></tr></thead><tbody><tr><td>A-01</td></tr></tbody></table></main>',
    probes:[{role:'table',name:'Pending orders'}]
  }
];
export const fixtureById = (id: string) => fixtures.find(f => f.id === id);
