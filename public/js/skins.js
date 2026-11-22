// The four weasels you can pick. Purely cosmetic: same hitbox and physics.

export const SKINS = [
  { id:'bandit', name:'Bandit', species:'weasel', tag:'Cocky daredevil',
    fur:'#B5672E', furD:'#8A4A1F', shade:'#9A5424', belly:'#F8DDB4', tip:'#5B2D12', line:'#2B1709', nose:'#3B1F12', inner:'#E8968B',
    acc:'bandana', accCol:'#D8382C', accDark:'#9E2218', brow:'cocky', death:['Weasel down!', 'Gap got me!', 'Rematch. Now.'] },
  { id:'duchess', name:'Duchess', species:'ermine', tag:'Posh and very dramatic',
    fur:'#FBF8F3', furD:'#DCD5CE', shade:'#E7E1DA', belly:'#FFFFFF', tip:'#1F1A1A', line:'#3A2C2C', nose:'#E77F92', inner:'#F4B5C0',
    acc:'crown', accCol:'#F2C442', accDark:'#B98A1E', brow:'posh', lashes:true, death:['How undignified!', 'Fetch my smelling salts!', 'A ghastly end!'] },
  { id:'noodle', name:'Noodle', species:'ferret', tag:'Overthinks every jump',
    fur:'#EBD7AE', furD:'#6E4C34', shade:'#D6BE90', belly:'#FFF6E2', tip:'#4A3121', line:'#2C1D12', nose:'#D98A84', inner:'#E7A69B',
    acc:'glasses', accCol:'#3D6FB6', accDark:'#244A82', brow:'worried', mask:'#6E4C34', limbs:'#6E4C34', death:['Experiment over!', 'Hypothesis: ouch.', 'Back to the lab!'] },
  { id:'rocket', name:'Rocket', species:'mink', tag:'Has never once slowed down',
    fur:'#5E3A29', furD:'#3F251A', shade:'#4E2F21', belly:'#E9D2B4', tip:'#24130B', line:'#160B06', nose:'#2A140C', inner:'#C98A7E',
    acc:'goggles', accCol:'#F5B82E', accDark:'#B9801A', brow:'wild', chinOnly:true, death:['TOO SLOW!', 'Again again again!', 'I blinked!'] },
];

export const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];
