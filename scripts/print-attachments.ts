// Prints the origin/insertion → bone mapping for every muscle (for human review).
import { bonesInText } from '../src/shared/attachmentBones'
import { FACTS } from '../src/shared/facts'
import { CURRICULUM } from '../src/shared/curriculum'
const reg: Record<string, string> = {}
for (const u of CURRICULUM) for (const l of u.lessons) for (const s of l.structures) reg[s] ??= u.id
const short = (b: string[]) =>
  b.map((x) => x.replace('bone.', '').replace(/_bone$/, '').replace('_thoracic_vertebra', 'T').replace('_cervical_vertebra', 'C').replace('_lumbar_vertebra', 'L').replace('_rib', 'R').replace('phalanx_of_', 'ph.')).join(',')
for (const id of Object.keys(FACTS))
  console.log(id.replace('muscle.', '').padEnd(34), 'O:', short(bonesInText(FACTS[id].o, reg[id])).slice(0, 62).padEnd(62), 'I:', short(bonesInText(FACTS[id].i, reg[id])).slice(0, 70))
