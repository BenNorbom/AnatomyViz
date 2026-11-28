import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { bonesInText } from '../src/shared/attachmentBones'
import { FACTS } from '../src/shared/facts'
import { CURRICULUM } from '../src/shared/curriculum'

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))
const regionOf: Record<string, string> = {}
for (const u of CURRICULUM) for (const l of u.lessons) for (const s of l.structures) regionOf[s] ??= u.id
const O = (id: string) => bonesInText(FACTS[id].o, regionOf[id]).sort()
const I = (id: string) => bonesInText(FACTS[id].i, regionOf[id]).sort()

describe('origin/insertion text → bones', () => {
  it('every mapped id is a real bone in the model', () => {
    const bad: string[] = []
    for (const id of Object.keys(FACTS))
      for (const b of [...O(id), ...I(id)]) if (!manifest.structures[b] || manifest.structures[b].system !== 'bone') bad.push(`${id} -> ${b}`)
    expect(bad).toEqual([])
  })

  it('classic muscles map to the right bones', () => {
    expect(O('muscle.deltoid')).toEqual(['bone.clavicle', 'bone.scapula'])
    expect(I('muscle.deltoid')).toEqual(['bone.humerus'])
    expect(O('muscle.biceps_brachii')).toEqual(['bone.scapula'])
    expect(I('muscle.biceps_brachii')).toEqual(['bone.radius'])
    expect(I('muscle.brachialis')).toEqual(['bone.ulna'])
    expect(O('muscle.supraspinatus')).toEqual(['bone.scapula'])
    expect(I('muscle.supraspinatus')).toEqual(['bone.humerus'])
    expect(I('muscle.extensor_carpi_radialis_longus')).toEqual(['bone.second_metacarpal_bone'])
    expect(I('muscle.extensor_carpi_ulnaris')).toEqual(['bone.fifth_metacarpal_bone'])
    expect(I('muscle.flexor_carpi_ulnaris')).toEqual(['bone.fifth_metacarpal_bone', 'bone.hamate', 'bone.pisiform'])
    expect(I('muscle.gastrocnemius')).toEqual(['bone.calcaneus'])
    expect(I('muscle.sartorius')).toEqual(['bone.tibia'])
    expect(O('muscle.sartorius')).toEqual(['bone.hip_bone'])
    expect(I('muscle.biceps_femoris')).toEqual(['bone.fibula'])
  })

  it('phalanges respect digits and the thumb having no middle phalanx', () => {
    expect(I('muscle.flexor_digitorum_profundus')).toEqual(
      ['index_finger', 'little_finger', 'middle_finger', 'ring_finger'].map((d) => `bone.distal_phalanx_of_${d}`).sort()
    )
    expect(I('muscle.flexor_digitorum_superficialis')).toEqual(
      ['index_finger', 'little_finger', 'middle_finger', 'ring_finger'].map((d) => `bone.middle_phalanx_of_${d}`).sort()
    )
    expect(I('muscle.flexor_pollicis_longus')).toEqual(['bone.distal_phalanx_of_thumb'])
    expect(I('muscle.extensor_hallucis_longus')).toEqual(['bone.distal_phalanx_of_big_toe'])
  })

  it('avoids classic traps', () => {
    // "scaphoid fossa" belongs to the sphenoid, not the scaphoid (carpal)
    expect(O('muscle.tensor_veli_palatini')).toContain('bone.sphenoid_bone')
    expect(O('muscle.tensor_veli_palatini')).not.toContain('bone.scaphoid')
    // temporalis inserts on the coronoid process of the MANDIBLE, not the ulna
    expect(I('muscle.temporalis')).toEqual(['bone.mandible'])
    // pronator teres ulnar head: coronoid process of ulna
    expect(O('muscle.pronator_teres')).toEqual(['bone.humerus', 'bone.ulna'])
  })

  it('regressions found in manual review of all 203 mappings', () => {
    expect(O('muscle.platysma')).toEqual([]) // "infraclavicular" ≠ clavicle
    expect(O('muscle.mylohyoid')).toEqual(['bone.mandible']) // "mylohyoid line" ≠ hyoid
    expect(O('muscle.superior_pharyngeal_constrictor')).not.toContain('bone.hyoid_bone')
    expect(I('muscle.psoas_major')).toEqual(['bone.femur']) // "iliacus" ≠ iliac
    expect(O('muscle.transversus_thoracis')).toEqual(['bone.body_of_sternum', 'bone.xiphoid_process'])
    expect(O('muscle.latissimus_dorsi')).toEqual(
      expect.arrayContaining(['seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].map((o) => `bone.${o}_thoracic_vertebra`))
    )
    expect(O('muscle.latissimus_dorsi')).not.toContain('bone.first_thoracic_vertebra')
    expect(I('muscle.quadratus_lumborum')).toEqual(
      ['bone.twelfth_rib', 'bone.first_lumbar_vertebra', 'bone.second_lumbar_vertebra', 'bone.third_lumbar_vertebra', 'bone.fourth_lumbar_vertebra'].sort()
    )
    expect(I('muscle.extensor_digitorum_longus')).toEqual(
      expect.arrayContaining(['bone.middle_phalanx_of_second_toe', 'bone.distal_phalanx_of_little_toe'])
    )
    expect(O('muscle.flexor_hallucis_brevis')).not.toContain('bone.medial_cuneiform_bone')
    expect(I('muscle.tensor_veli_palatini')).toEqual([]) // hooks around the hamulus; inserts on palatine aponeurosis
  })

  it('vertebral ranges expand correctly', () => {
    expect(O('muscle.rhomboid_major')).toEqual(['second', 'third', 'fourth', 'fifth'].map((o) => `bone.${o}_thoracic_vertebra`).sort())
    expect(O('muscle.levator_scapulae')).toEqual(['bone.atlas', 'bone.axis', 'bone.third_cervical_vertebra', 'bone.fourth_cervical_vertebra'].sort())
    expect(O('muscle.rectus_capitis_posterior_major')).toEqual(['bone.axis'])
    expect(I('muscle.obliquus_capitis_inferior')).toEqual(['bone.atlas'])
    expect(O('muscle.serratus_posterior_inferior')).toEqual(
      ['bone.eleventh_thoracic_vertebra', 'bone.twelfth_thoracic_vertebra', 'bone.first_lumbar_vertebra', 'bone.second_lumbar_vertebra'].sort()
    )
  })

  it('ribs expand correctly', () => {
    expect(O('muscle.serratus_anterior')).toEqual(['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'].map((o) => `bone.${o}_rib`).sort())
    expect(O('muscle.pectoralis_minor')).toEqual(['third', 'fourth', 'fifth'].map((o) => `bone.${o}_rib`).sort())
  })
})
