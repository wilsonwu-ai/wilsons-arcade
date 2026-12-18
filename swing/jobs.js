// Fictional assignments. Only the local and program names describe real organizations.
export const cities={toronto:'Toronto',nyc:'New York City',boston:'Boston'}
export const shifts=[
  {
    kind:'hvac',title:'Rooftop HVAC',cargo:'duct',goal:'Join three duct sections to get the rooftop fan spinning.',
    toronto:['SMART Local 30 + SMART Local 540','The sheet metal crew needs ductwork from the South Central Ontario production shop.'],
    nyc:['SMART Local 28 + IBEW Local 3','The sheet metal crew and electricians are bringing a Midtown cooling unit online.'],
    boston:['SMART Local 17 + IBEW Local 103','Help the sheet metal crew connect the air ducts so Boston’s electricians can power up the fan.']
  },
  {
    kind:'steel',title:'Raise the steel',cargo:'beam',goal:'Guide three beams into the new frame.',
    toronto:['Ironworkers Local 721 + Hammer Heads','Meet the ironworkers and visitors from the Hammer Heads apprenticeship program above King Street.'],
    nyc:['Ironworkers Local 40','The Manhattan ironworkers are raising the last spans of a new tower.'],
    boston:['Ironworkers Local 7','A steel frame is taking shape above the Seaport. The ironworkers need the last three beams.']
  },
  {
    kind:'roof',title:'Cover the roof',cargo:'panel',goal:'Fit the three roof panels before the next downpour.',
    toronto:['SMART Local 30 + CUPE Local 79','The roofers are closing in a community centre for city recreation staff.'],
    nyc:['Roofers Local 8 + DC 37','The roofers are covering a new neighbourhood centre for city employees.'],
    boston:['Roofers Local 33 + Boston Teachers Union','The roofers are getting the school ready for teachers and students.']
  },
  {
    kind:'transit',title:'Clear the detour',cargo:'marker',goal:'Drop three detour markers to guide the bus through.',
    toronto:['TTC · ATU Local 113 + CUPE Local 416','City crews need to mark a lane around the street works for a TTC bus operator.'],
    nyc:['MTA · TWU Local 100','Help a New York City bus operator thread a detour past the road crew.'],
    boston:['MBTA · Boston Carmen’s Union · ATU Local 589','A Route 1 driver needs a clear path through the work zone.']
  }
]

export function assigned(city,index){
  const job=shifts[index], [crew,brief]=job[city]
  return {...job,crew,brief,index,city,distance:330+index*100}
}

// Extra rings on the approach widen the timing window. Each missed lift slows
// the next pass so the player can keep working without losing finished pieces.
export function liftState(job,step,time,misses,rings){
  const radius=Math.min(.235,.117-step*.013+.015*rings+.024*misses)
  const target=[.27,.68,.43,.72,.32,.58][(step+job.index)%6]
  const rate=(.67+step*.095+job.index*.023)/(1+misses*.17)
  const pos=1-Math.abs(1-(time*rate)%2)
  return {pos,target,radius,hit:Math.abs(pos-target)<=radius}
}

// Match a local number with or without punctuation, and let players type the
// trade before the number even when the abbreviation comes first on the card.
export function matchesCrew(row,input){
  const words=s=>s.toLowerCase().replace(/\b(local|union)\b/g,'').match(/[a-z]+|\d+/g)||[]
  const tokens=words(input)
  const name=words(row.join(' ')).join('')
  return tokens.every(t=>name.includes(t))
}
