// Facts for organs, vessels, nerves, brain and connective tissue, in standard textbook form
// (terminology and vertebral levels follow Moore's Clinically Oriented Anatomy where sources differ).
// Reviewed like the muscle facts: pipeline/structure-crosscheck.ts compares them with Wikipedia
// infoboxes; anything that does not agree automatically is resolved in STRUCTURE_REVIEW
// (src/shared/factReview.ts). tests/facts.test.ts fails on unreviewed facts.
// Content boundary (user preference): genital organs are not described.
//
//   where     location / course (all)
//   from      SHORT quiz answer: artery = arises from; vein = drains into; nerve = arises from
//   to        artery = supplies / branches; vein = drains (territory); nerve = supplies
//   relations key relations (organs)
//   supply    arterial supply (organs, CNS)
//   fn        function / clinical note
export interface StructureFacts {
  where: string
  from?: string
  to?: string
  relations?: string
  supply?: string
  fn?: string
}

const CORONARY_NOTE = 'Coronary arteries fill mainly in diastole.'

export const STRUCTURE_FACTS: Record<string, StructureFacts> = {
  // ================= THORAX: heart =================
  'organ.right_atrium': {
    where: 'Forms the right border of the heart (middle mediastinum)',
    relations: 'Receives the superior vena cava, inferior vena cava and coronary sinus; its right auricle overlaps the root of the ascending aorta',
    supply: 'Right coronary artery (the sinu-atrial nodal branch usually arises from it)',
    fn: 'Receives deoxygenated systemic venous blood and passes it through the tricuspid valve into the right ventricle; contains the sinu-atrial node'
  },
  'organ.left_atrium': {
    where: 'Forms most of the base (posterior surface) of the heart',
    relations: 'Lies directly anterior to the esophagus; receives the four pulmonary veins',
    supply: 'Mainly the circumflex branch of the left coronary artery',
    fn: 'Receives oxygenated blood from the lungs and passes it through the mitral valve into the left ventricle'
  },
  'organ.ventricle': {
    where: 'The right ventricle forms most of the anterior (sternocostal) surface; the left ventricle forms the apex, most of the left border and most of the diaphragmatic surface',
    relations: 'Separated by the interventricular septum; the apex lies in the left 5th intercostal space at the midclavicular line',
    supply: 'Right and left coronary arteries; the anterior interventricular branch supplies the anterior two-thirds of the interventricular septum',
    fn: 'Pump blood into the pulmonary trunk (right ventricle) and the aorta (left ventricle); the left ventricular wall is two to three times thicker than the right'
  },
  'organ.tricuspid_valve': {
    where: 'Guards the right atrioventricular orifice',
    relations: 'Three cusps (anterior, posterior, septal) tethered by chordae tendineae to the papillary muscles of the right ventricle',
    fn: 'Prevents backflow from the right ventricle into the right atrium during systole; best heard at the left lower sternal border (left 4th/5th intercostal space)'
  },
  'organ.pulmonary_valve': {
    where: 'At the top of the conus arteriosus (infundibulum) of the right ventricle, opening into the pulmonary trunk',
    relations: 'Three semilunar cusps; lies behind the medial end of the left 3rd costal cartilage',
    fn: 'Prevents backflow from the pulmonary trunk into the right ventricle during diastole; best heard at the left 2nd intercostal space'
  },
  'organ.mitral_valve': {
    where: 'Guards the left atrioventricular orifice',
    relations: 'Two cusps (anterior and posterior) tethered by chordae tendineae to the papillary muscles of the left ventricle',
    fn: 'Prevents backflow from the left ventricle into the left atrium during systole; best heard over the apex (left 5th intercostal space, midclavicular line)'
  },
  'organ.aortic_valve': {
    where: 'Between the left ventricle and the ascending aorta',
    relations: 'Three semilunar cusps (right, left and posterior in current terminology; the model uses older names); the right and left aortic sinuses give rise to the right and left coronary arteries',
    fn: 'Prevents backflow from the aorta into the left ventricle during diastole; best heard at the right 2nd intercostal space'
  },
  'organ.papillary_muscles_of_right_ventricle': {
    where: 'Conical muscles projecting from the wall of the right ventricle: anterior (largest), posterior and septal',
    relations: 'Attach by chordae tendineae to the cusps of the tricuspid valve',
    fn: 'Contract just before ventricular systole, tightening the chordae so the cusps cannot evert (prolapse) into the atrium'
  },
  'organ.papillary_muscles_of_left_ventricle': {
    where: 'Two papillary muscles (anterior and posterior) in the left ventricle, larger than those of the right',
    relations: 'Attach by chordae tendineae to the cusps of the mitral valve',
    fn: 'Contract just before ventricular systole, tightening the chordae so the cusps cannot evert (prolapse) into the atrium'
  },

  // ================= THORAX: coronary vessels =================
  'artery.right_coronary_artery': {
    where: 'Runs in the right part of the coronary (atrioventricular) sulcus',
    from: 'Ascending aorta (right aortic sinus)',
    to: `Right atrium, most of the right ventricle, part of the left ventricle and the posterior third of the interventricular septum; the SA node (~60%) and AV node (~80%). ${CORONARY_NOTE}`
  },
  'artery.left_coronary_artery': {
    where: 'Passes between the left auricle and the pulmonary trunk to the coronary sulcus, where it divides',
    from: 'Ascending aorta (left aortic sinus)',
    to: `Divides into the anterior interventricular and circumflex branches: left atrium, most of the left ventricle, part of the right ventricle, anterior two-thirds of the interventricular septum; the SA node in ~40%. ${CORONARY_NOTE}`
  },
  'artery.left_anterior_interventricular_branch_of_coronary_artery': {
    where: 'Runs in the anterior interventricular groove toward the apex',
    from: 'Left coronary artery',
    to: 'Both ventricles and the anterior two-thirds of the interventricular septum (including the bundle branches); gives diagonal branches'
  },
  'artery.left_circumflex_branch_of_coronary_artery': {
    where: 'Follows the coronary sulcus around the left border of the heart to its posterior surface',
    from: 'Left coronary artery',
    to: 'Left atrium and left ventricle (gives the left marginal artery)'
  },
  'artery.right_marginal_branch_of_coronary_artery': {
    where: 'Runs along the inferior (acute) margin of the heart toward the apex',
    from: 'Right coronary artery',
    to: 'Right ventricle and the apex'
  },
  'artery.right_posterior_interventricular_branch_of_coronary_artery': {
    where: 'Runs in the posterior interventricular groove toward the apex',
    from: 'Right coronary artery',
    to: 'Both ventricles and the posterior third of the interventricular septum; arises from the right coronary artery in about two-thirds of people (right dominance)'
  },
  'vein.coronary_sinus': {
    where: 'Runs from left to right in the posterior part of the coronary sulcus',
    from: 'Right atrium',
    to: 'Most of the heart: receives the great, middle and small cardiac veins and the posterior vein of the left ventricle'
  },
  'vein.great_cardiac_vein': {
    where: 'Ascends in the anterior interventricular groove beside the anterior interventricular artery, then runs left in the coronary sulcus',
    from: 'Coronary sinus',
    to: 'The territory of the left coronary artery'
  },
  'vein.middle_cardiac_vein': {
    where: 'Runs in the posterior interventricular groove beside the posterior interventricular artery',
    from: 'Coronary sinus',
    to: 'Posterior parts of both ventricles and of the interventricular septum'
  },
  'vein.small_cardiac_vein': {
    where: 'Accompanies the right marginal artery, then runs in the coronary sulcus',
    from: 'Coronary sinus',
    to: 'Right atrium and right ventricle (posterior and inferior parts)'
  },

  // ================= THORAX: great vessels =================
  'artery.ascending_aorta': {
    where: 'Middle mediastinum, within the pericardial sac, from the aortic orifice to the level of the sternal angle',
    from: 'Left ventricle',
    to: 'Its only branches are the right and left coronary arteries'
  },
  'artery.arch_of_aorta': {
    where: 'Superior mediastinum: begins and ends at the level of the sternal angle (T4/T5), arching posteriorly and to the left over the left main bronchus and pulmonary root',
    from: 'Ascending aorta',
    to: 'Brachiocephalic trunk, left common carotid artery and left subclavian artery; connected to the left pulmonary artery by the ligamentum arteriosum, around which the left recurrent laryngeal nerve hooks'
  },
  'artery.brachiocephalic_artery': {
    where: 'Superior mediastinum, ascending to the right behind the manubrium',
    from: 'Arch of aorta',
    to: 'Divides behind the right sternoclavicular joint into the right common carotid and right subclavian arteries'
  },
  'artery.common_carotid_artery': {
    where: 'Ascends in the carotid sheath with the internal jugular vein (lateral) and the vagus nerve (posterior)',
    from: 'Right: brachiocephalic trunk; left: arch of aorta',
    to: 'Divides at about the superior border of the thyroid cartilage (C3–C4) into the internal and external carotid arteries'
  },
  'artery.subclavian_artery': {
    where: 'Arches over the first rib, passing posterior to scalenus anterior',
    from: 'Right: brachiocephalic trunk; left: arch of aorta',
    to: 'Vertebral, internal thoracic, thyrocervical trunk, costocervical trunk (and often the dorsal scapular artery); continues as the axillary artery at the lateral border of the first rib'
  },
  'artery.descending_thoracic_aorta': {
    where: 'Posterior mediastinum, left of the vertebral column, from T4/T5 to the aortic hiatus of the diaphragm (T12)',
    from: 'Arch of aorta',
    to: 'Posterior intercostal, subcostal, bronchial, esophageal, pericardial and superior phrenic arteries; continues as the abdominal aorta'
  },
  'artery.pulmonary_trunk': {
    where: 'Ascends from the right ventricle to the left of the ascending aorta; divides in the concavity of the aortic arch at about the level of the sternal angle',
    from: 'Right ventricle',
    to: 'Right and left pulmonary arteries (deoxygenated blood to the lungs)'
  },
  'artery.left_pulmonary_artery': {
    where: 'Passes anterior to the descending aorta and the left main bronchus to the hilum of the left lung',
    from: 'Pulmonary trunk',
    to: 'Left lung; joined to the arch of the aorta by the ligamentum arteriosum'
  },
  'artery.right_pulmonary_artery': {
    where: 'Passes horizontally to the right, posterior to the ascending aorta and superior vena cava and anterior to the right main bronchus',
    from: 'Pulmonary trunk',
    to: 'Right lung'
  },
  'vein.superior_vena_cava': {
    where: 'Formed behind the right 1st costal cartilage by the union of the brachiocephalic veins; descends to the right of the ascending aorta',
    from: 'Right atrium',
    to: 'Head, neck, upper limbs and thoracic wall; receives the azygos vein'
  },
  'vein.inferior_vena_cava': {
    where: 'Formed at L5 by the union of the common iliac veins; ascends to the right of the abdominal aorta and passes through the caval opening of the diaphragm at T8',
    from: 'Right atrium',
    to: 'Lower limbs, pelvis and abdomen (including the hepatic and renal veins)'
  },
  'vein.left_brachiocephalic_vein': {
    where: 'Formed behind the left sternoclavicular joint; crosses obliquely to the right behind the manubrium, anterior to the branches of the aortic arch; about twice as long as the right',
    from: 'Superior vena cava',
    to: 'Left side of the head and neck and the left upper limb (left internal jugular + left subclavian veins); receives the thoracic duct at the left venous angle'
  },
  'vein.right_brachiocephalic_vein': {
    where: 'Formed behind the right sternoclavicular joint; descends almost vertically',
    from: 'Superior vena cava',
    to: 'Right side of the head and neck and the right upper limb (right internal jugular + right subclavian veins)'
  },
  'vein.right_superior_pulmonary_vein': { where: 'From the hilum of the right lung to the left atrium', from: 'Left atrium', to: 'Oxygenated blood from the upper and middle lobes of the right lung' },
  'vein.right_inferior_pulmonary_vein': { where: 'From the hilum of the right lung to the left atrium', from: 'Left atrium', to: 'Oxygenated blood from the lower lobe of the right lung' },
  'vein.left_superior_pulmonary_vein': { where: 'From the hilum of the left lung to the left atrium', from: 'Left atrium', to: 'Oxygenated blood from the upper lobe of the left lung (including the lingula)' },
  'vein.left_inferior_pulmonary_vein': { where: 'From the hilum of the left lung to the left atrium', from: 'Left atrium', to: 'Oxygenated blood from the lower lobe of the left lung' },

  // ================= THORAX: airways & lungs =================
  'organ.trachea': {
    where: 'From the inferior border of the cricoid cartilage (C6) to its bifurcation at the carina, at the level of the sternal angle (T4/T5)',
    relations: 'Anterior to the esophagus; C-shaped hyaline cartilage rings, open posteriorly where the trachealis muscle lies',
    supply: 'Inferior thyroid and bronchial arteries',
    fn: 'Conducts air to and from the lungs'
  },
  'organ.right_main_bronchus': {
    where: 'From the carina to the hilum of the right lung',
    relations: 'Wider, shorter and more vertical than the left, so inhaled foreign bodies lodge more often on the right; gives off the upper lobe bronchus before entering the hilum',
    fn: 'Conducts air to the right lung (three lobar bronchi)'
  },
  'organ.left_main_bronchus': {
    where: 'From the carina to the hilum of the left lung',
    relations: 'Longer, narrower and more horizontal than the right; passes inferior to the arch of the aorta and anterior to the esophagus and descending aorta',
    fn: 'Conducts air to the left lung (two lobar bronchi)'
  },
  'organ.upper_lobe_of_right_lung': {
    where: 'Superior lobe of the right lung, above the horizontal fissure; its apex rises above the clavicle into the root of the neck',
    relations: 'Separated from the middle lobe by the horizontal fissure and from the lower lobe by the oblique fissure; three bronchopulmonary segments (apical, posterior, anterior)',
    supply: 'Pulmonary arteries (blood for gas exchange); bronchial arteries (nutrition of the bronchial tree)',
    fn: 'Gas exchange'
  },
  'organ.middle_lobe_of_lung': {
    where: 'Right lung only, between the horizontal and oblique fissures, anteriorly',
    relations: 'Lies against the right border of the heart; two bronchopulmonary segments (lateral and medial)',
    supply: 'Pulmonary arteries (blood for gas exchange); bronchial arteries (nutrition of the bronchial tree)',
    fn: 'Gas exchange'
  },
  'organ.lower_lobe_of_right_lung': {
    where: 'Posteroinferior lobe of the right lung, below and behind the oblique fissure',
    relations: 'Forms most of the posterior and diaphragmatic surfaces; rests on the right dome of the diaphragm, above the liver; superior segment plus four basal segments',
    supply: 'Pulmonary arteries (blood for gas exchange); bronchial arteries (nutrition of the bronchial tree)',
    fn: 'Gas exchange'
  },
  'organ.upper_lobe_of_left_lung': {
    where: 'Superior lobe of the left lung, above the oblique fissure; includes the lingula',
    relations: 'Its anterior border has the cardiac notch, which overlies the heart; the lingula is the left counterpart of the right middle lobe',
    supply: 'Pulmonary arteries (blood for gas exchange); bronchial arteries (nutrition of the bronchial tree)',
    fn: 'Gas exchange'
  },
  'organ.lower_lobe_of_left_lung': {
    where: 'Posteroinferior lobe of the left lung, below and behind the oblique fissure',
    relations: 'Forms most of the posterior and diaphragmatic surfaces; rests on the left dome of the diaphragm, above the stomach and spleen',
    supply: 'Pulmonary arteries (blood for gas exchange); bronchial arteries (nutrition of the bronchial tree)',
    fn: 'Gas exchange'
  },

  // ================= THORAX: mediastinum =================
  'organ.esophagus': {
    where: 'From the pharynx at C6 through the superior and posterior mediastinum; passes through the esophageal hiatus of the diaphragm at T10 and joins the stomach at about T11',
    relations: 'Posterior to the trachea and the left atrium; to the right of the descending thoracic aorta; constricted by the cricopharyngeus, by the arch of the aorta and left main bronchus, and at the diaphragm',
    supply: 'Inferior thyroid arteries (cervical part), esophageal branches of the thoracic aorta (thoracic part), left gastric artery (abdominal part)',
    fn: 'Transports swallowed food to the stomach by peristalsis'
  },
  'vein.azygos_vein': {
    where: 'Ascends on the right side of the vertebral bodies in the posterior mediastinum, then arches over the root of the right lung at T4',
    from: 'Superior vena cava',
    to: 'Right posterior intercostal veins, hemiazygos and accessory hemiazygos veins, esophageal and bronchial veins; a link between the superior and inferior caval systems'
  },
  'vein.hemiazygos_vein': {
    where: 'Ascends on the left side of the lower thoracic vertebral bodies and crosses to the right behind the aorta and esophagus at about T9',
    from: 'Azygos vein',
    to: 'Lower left posterior intercostal veins, left subcostal vein and left ascending lumbar vein'
  },
  'vein.accessory_hemiazygos_vein': {
    where: 'Descends on the left side of the middle thoracic vertebral bodies and crosses to the right at about T8',
    from: 'Azygos vein',
    to: 'Left posterior intercostal veins of the middle intercostal spaces (about the 4th–8th)'
  },
  'organ.thymus': {
    where: 'Superior mediastinum, extending into the anterior mediastinum, behind the manubrium',
    relations: 'Anterior to the great vessels and pericardium; large in children, largely replaced by fat after puberty',
    supply: 'Branches of the internal thoracic (anterior intercostal, mediastinal) and inferior thyroid arteries',
    fn: 'Maturation of T lymphocytes'
  },
  'artery.internal_thoracic_artery': {
    where: 'Descends about 1 cm lateral to the sternum, behind the costal cartilages',
    from: 'Subclavian artery',
    to: 'Anterior intercostal arteries, thymus and pericardium; divides in the 6th intercostal space into the superior epigastric and musculophrenic arteries; commonly used for coronary bypass grafts'
  },

  // ================= ABDOMEN: gut =================
  'organ.stomach': {
    where: 'Left upper quadrant (epigastric, umbilical and left hypochondrial regions), between the esophagus and the duodenum',
    relations: 'Stomach bed (posterior): lesser sac, pancreas, left kidney and suprarenal gland, spleen, left colic flexure; anterior: liver (left lobe), diaphragm, anterior abdominal wall. Parts: cardia, fundus, body, pyloric part',
    supply: 'Branches of the celiac trunk: left and right gastric, left and right gastro-omental, short gastric arteries',
    fn: 'Stores and mixes food; acid and pepsin digestion'
  },
  'organ.duodenum': {
    where: 'C-shaped, around the head of the pancreas, at about L1–L3; four parts (superior, descending, horizontal, ascending); retroperitoneal except its first 2 cm (the ampulla)',
    relations: 'The bile duct and main pancreatic duct open at the major duodenal papilla in the descending part; the superior mesenteric vessels cross anterior to the horizontal part, which lies on the inferior vena cava and aorta; ends at the duodenojejunal flexure',
    supply: 'Gastroduodenal and superior pancreaticoduodenal arteries (celiac trunk) and inferior pancreaticoduodenal arteries (superior mesenteric); the foregut–midgut junction is at the major papilla',
    fn: 'Receives bile and pancreatic juice; digestion'
  },
  'organ.jejunum': {
    where: 'Proximal two-fifths of the small intestine beyond the duodenum, mostly in the left upper part of the infracolic compartment; intraperitoneal on the mesentery',
    relations: 'Compared with the ileum: wider and thicker-walled, redder, with long vasa recta, few arterial arcades and little mesenteric fat',
    supply: 'Jejunal arteries (superior mesenteric artery)',
    fn: 'Digestion and absorption'
  },
  'organ.ileum': {
    where: 'Distal three-fifths of the small intestine, mostly in the right lower quadrant and pelvis; ends at the ileocecal junction',
    relations: 'Compared with the jejunum: thinner wall, shorter vasa recta, more arcades, more mesenteric fat, Peyer patches',
    supply: 'Ileal arteries and the ileocolic artery (superior mesenteric artery)',
    fn: 'Absorption; the terminal ileum absorbs vitamin B12 and bile salts'
  },
  'organ.mesentery_of_small_intestine': {
    where: 'Fan-shaped peritoneal fold; its root (about 15 cm) runs obliquely from the duodenojejunal flexure (left of L2) to the right sacro-iliac joint',
    relations: 'The root crosses the horizontal part of the duodenum, aorta, inferior vena cava, right ureter and right psoas major; contains the jejunal and ileal vessels, lymph nodes and nerves',
    fn: 'Suspends the jejunum and ileum from the posterior abdominal wall'
  },
  'organ.ileocecal_junction': {
    where: 'Right iliac fossa, where the ileum opens into the cecum',
    relations: 'The ileal orifice is guarded by the ileocecal valve (lips)',
    supply: 'Ileocolic artery',
    fn: 'Regulates passage of ileal contents and limits reflux from the cecum'
  },
  'organ.appendix': {
    where: 'Blind tube from the posteromedial cecum, below the ileocecal junction; most often retrocecal',
    relations: 'Its base lies deep to McBurney point (one-third of the way from the anterior superior iliac spine to the umbilicus); the taeniae coli converge on its base',
    supply: 'Appendicular artery (from the ileocolic artery), in the mesoappendix',
    fn: 'Lymphoid tissue; appendicitis is a common surgical emergency'
  },
  'organ.ascending_colon': {
    where: 'Right side of the abdomen, from the cecum up to the right colic (hepatic) flexure under the liver; secondarily retroperitoneal',
    relations: 'Lies on the iliacus, quadratus lumborum and right kidney; the right paracolic gutter is lateral to it',
    supply: 'Ileocolic and right colic arteries (superior mesenteric artery)',
    fn: 'Absorbs water and electrolytes'
  },
  'organ.transverse_colon': {
    where: 'From the right colic (hepatic) flexure to the left colic (splenic) flexure; intraperitoneal on the transverse mesocolon, the most mobile part of the colon',
    relations: 'The greater omentum hangs from it',
    supply: 'Middle colic artery (superior mesenteric) for most of it; the distal third via the left colic artery (inferior mesenteric) — the midgut–hindgut junction',
    fn: 'Absorbs water and electrolytes'
  },
  'organ.descending_colon': {
    where: 'Left side of the abdomen, from the left colic (splenic) flexure down to the left iliac fossa, where the sigmoid colon begins; secondarily retroperitoneal',
    relations: 'Lies on the quadratus lumborum, iliacus and lateral border of the left kidney; the left paracolic gutter is lateral to it',
    supply: 'Left colic artery (inferior mesenteric artery)',
    fn: 'Absorbs water; stores feces'
  },
  'organ.taeniae_coli': {
    where: 'Three longitudinal bands of the outer muscle layer along the cecum and colon (taenia libera, mesocolica and omentalis)',
    relations: 'Converge at the base of the appendix (a surgical guide to finding it); their tone gathers the wall into haustra',
    fn: 'Longitudinal muscle of the colon'
  },
  'organ.rectum': {
    where: 'Continues the sigmoid colon at about S3, follows the sacral curve and ends at the anorectal junction, where puborectalis slings around it',
    relations: 'Sacrum and coccyx posteriorly; peritoneum covers only its upper two-thirds',
    supply: 'Superior rectal (inferior mesenteric), middle rectal (internal iliac) and inferior rectal (internal pudendal) arteries',
    fn: 'Holds feces before defecation'
  },

  // ================= ABDOMEN: liver, biliary tree, pancreas, spleen =================
  'organ.liver': {
    where: 'Right hypochondrium and epigastrium, under the diaphragm, mostly behind the right ribs',
    relations: 'Visceral surface contacts the stomach, duodenum, gallbladder, right colic flexure and right kidney; the bare area lies directly on the diaphragm. The model shows the eight Couinaud segments',
    supply: 'Hepatic artery proper (~25%) and hepatic portal vein (~75%); drains via the hepatic veins into the inferior vena cava',
    fn: 'Metabolism, bile production, storage (glycogen), detoxification, synthesis of plasma proteins'
  },
  'organ.gallbladder': {
    where: 'In the gallbladder fossa on the visceral surface of the liver; its fundus lies at the tip of the right 9th costal cartilage in the midclavicular line',
    relations: 'Its neck continues as the cystic duct; lies on the duodenum and transverse colon',
    supply: 'Cystic artery, usually from the right hepatic artery, in the cystohepatic triangle',
    fn: 'Stores and concentrates bile'
  },
  'organ.cystic_duct': {
    where: 'From the neck of the gallbladder to its union with the common hepatic duct',
    relations: 'Joins the common hepatic duct to form the bile duct; its mucosa forms a spiral fold; borders the cystohepatic triangle',
    fn: 'Carries bile into and out of the gallbladder'
  },
  'organ.common_hepatic_duct': {
    where: 'Formed near the porta hepatis by the union of the right and left hepatic ducts',
    relations: 'Joins the cystic duct to form the bile duct, in the free edge of the lesser omentum (hepatoduodenal ligament)',
    fn: 'Drains bile from the liver'
  },
  'organ.pancreas': {
    where: 'Retroperitoneal, across the posterior abdominal wall at about L1–L2, behind the stomach',
    relations: 'Head in the C of the duodenum (uncinate process behind the superior mesenteric vessels); neck anterior to the formation of the portal vein; body over the aorta and left kidney; tail reaches the splenic hilum',
    supply: 'Pancreaticoduodenal arteries (gastroduodenal and superior mesenteric) and pancreatic branches of the splenic artery',
    fn: 'Exocrine: digestive enzymes; endocrine (islets): insulin and glucagon'
  },
  'organ.pancreatic_duct': {
    where: 'Runs the length of the pancreas from tail to head',
    relations: 'Joins the bile duct to form the hepatopancreatic ampulla, which opens at the major duodenal papilla in the descending duodenum',
    fn: 'Carries pancreatic juice to the duodenum'
  },
  'organ.spleen': {
    where: 'Left hypochondrium, behind ribs 9–11 along the axis of the 10th rib; intraperitoneal',
    relations: 'Diaphragm (posterolateral), stomach (anterior), left kidney (posteromedial), left colic flexure (inferior); the tail of the pancreas reaches its hilum',
    supply: 'Splenic artery (celiac trunk); drains via the splenic vein to the portal vein',
    fn: 'Filters blood (removes old red cells) and mounts immune responses'
  },

  // ================= ABDOMEN: kidneys =================
  'organ.kidney': {
    where: 'Retroperitoneal on the posterior abdominal wall at about T12–L3; the right kidney lies slightly lower than the left',
    relations: 'Posteriorly: diaphragm, psoas major, quadratus lumborum, transversus abdominis. Hilum (anterior to posterior): renal vein, renal artery, renal pelvis',
    supply: 'Renal artery (segmental arteries are end arteries)',
    fn: 'Filters blood and forms urine; regulates blood pressure and fluid balance; secretes erythropoietin and renin'
  },
  'organ.adrenal_gland': {
    where: 'On the superomedial pole of each kidney, retroperitoneal, within the renal fascia; the right is pyramidal, the left crescent-shaped',
    relations: 'The right lies posterior to the inferior vena cava; the left is near the aorta, pancreas and stomach',
    supply: 'Superior (inferior phrenic), middle (aorta) and inferior (renal) suprarenal arteries; the right suprarenal vein drains into the IVC, the left into the left renal vein',
    fn: 'Cortex: corticosteroids and aldosterone; medulla: adrenaline and noradrenaline'
  },
  'organ.ureter': {
    where: 'Retroperitoneal, from the renal pelvis down on psoas major, across the pelvic brim at the bifurcation of the common iliac artery, to the bladder',
    relations: 'Crossed anteriorly by the gonadal vessels; narrowest (where stones lodge) at the ureteropelvic junction, at the pelvic brim and where it passes through the bladder wall',
    supply: 'Branches of the renal, gonadal, common and internal iliac arteries along its course',
    fn: 'Carries urine to the bladder by peristalsis'
  },
  'artery.renal_artery': {
    where: 'At about L1/L2; the right passes posterior to the inferior vena cava and is longer than the left',
    from: 'Abdominal aorta',
    to: 'Kidney (divides into segmental arteries at the hilum); also the inferior suprarenal artery and ureteric branches'
  },
  'vein.left_renal_vein': {
    where: 'Crosses anterior to the aorta, just inferior to the origin of the superior mesenteric artery (where it can be compressed)',
    from: 'Inferior vena cava',
    to: 'Left kidney; also receives the left suprarenal and left gonadal veins'
  },
  'vein.right_renal_vein': {
    where: 'Short; passes directly from the right kidney to the inferior vena cava',
    from: 'Inferior vena cava',
    to: 'Right kidney'
  },

  // ================= ABDOMEN: aorta and branches =================
  'artery.abdominal_aorta': {
    where: 'From the aortic hiatus (T12) on the vertebral bodies, just left of the midline, to its bifurcation at L4 (about the level of the umbilicus); the inferior vena cava lies on its right',
    from: 'Descending thoracic aorta',
    to: 'Unpaired visceral (celiac trunk, superior and inferior mesenteric), paired visceral (suprarenal, renal, gonadal) and parietal (inferior phrenic, lumbar, median sacral) branches; ends as the common iliac arteries'
  },
  'artery.celiac_trunk': {
    where: 'Arises at T12, just below the aortic hiatus; the artery of the foregut',
    from: 'Abdominal aorta',
    to: 'Left gastric, splenic and common hepatic arteries: abdominal esophagus, stomach, proximal duodenum, liver, gallbladder, pancreas and spleen'
  },
  'artery.left_gastric_artery': {
    where: 'Ascends to the cardia, then runs along the lesser curvature of the stomach',
    from: 'Celiac trunk',
    to: 'Lesser curvature of the stomach and the abdominal esophagus; the smallest celiac branch'
  },
  'artery.splenic_artery': {
    where: 'Runs a tortuous course to the left along the superior border of the pancreas, behind the stomach',
    from: 'Celiac trunk',
    to: 'Spleen, body and tail of the pancreas, short gastric and left gastro-omental arteries; the largest celiac branch'
  },
  'artery.common_hepatic_artery': {
    where: 'Runs to the right along the superior border of the pancreas',
    from: 'Celiac trunk',
    to: 'Gastroduodenal artery and hepatic artery proper (which gives the right gastric, right and left hepatic arteries)'
  },
  'artery.superior_mesenteric_artery': {
    where: 'Arises at L1 about 1 cm below the celiac trunk; runs behind the neck of the pancreas and anterior to the left renal vein and the horizontal part of the duodenum',
    from: 'Abdominal aorta',
    to: 'Midgut: distal duodenum, jejunum, ileum, cecum, appendix, ascending colon and most of the transverse colon (inferior pancreaticoduodenal, jejunal, ileal, ileocolic, right colic and middle colic arteries)'
  },
  'artery.inferior_mesenteric_artery': {
    where: 'Arises at L3 and passes inferiorly and to the left',
    from: 'Abdominal aorta',
    to: 'Hindgut: distal third of the transverse colon, descending and sigmoid colon, upper rectum (left colic, sigmoid and superior rectal arteries)'
  },
  'artery.common_iliac_artery': {
    where: 'From the aortic bifurcation (L4) to about the level of the sacro-iliac joint (L5/S1)',
    from: 'Abdominal aorta',
    to: 'Divides into the internal and external iliac arteries; the ureter crosses near the bifurcation'
  },

  // ================= ABDOMEN: portal and hepatic veins =================
  'vein.hepatic_portal_vein': {
    where: 'Formed behind the neck of the pancreas by the union of the superior mesenteric and splenic veins; ascends in the hepatoduodenal ligament posterior to the bile duct and hepatic artery',
    from: 'Liver',
    to: 'The abdominal gut, spleen, pancreas and gallbladder; brings about 75% of the liver’s blood; divides into right and left branches at the porta hepatis'
  },
  'vein.splenic_vein': {
    where: 'Runs from the splenic hilum to the right, behind the body and tail of the pancreas',
    from: 'Hepatic portal vein',
    to: 'Spleen, pancreas and part of the stomach; usually receives the inferior mesenteric vein; unites with the superior mesenteric vein to form the portal vein'
  },
  'vein.superior_mesenteric_vein': {
    where: 'Ascends in the root of the mesentery to the right of the superior mesenteric artery',
    from: 'Hepatic portal vein',
    to: 'Midgut territory; unites with the splenic vein behind the neck of the pancreas to form the portal vein'
  },
  'vein.inferior_mesenteric_vein': {
    where: 'Ascends to the left of the inferior mesenteric artery and the duodenojejunal flexure',
    from: 'Splenic vein',
    to: 'Hindgut territory: rectum (superior rectal vein), sigmoid and descending colon; usually ends in the splenic vein'
  },
  'vein.right_hepatic_vein': { where: 'Within the liver, between its right segments', from: 'Inferior vena cava', to: 'Right part of the liver (segments V–VIII)' },
  'vein.middle_hepatic_vein': { where: 'Within the liver, in the plane that divides it into right and left halves (main portal fissure)', from: 'Inferior vena cava', to: 'Central part of the liver (segments IV, V and VIII)' },
  'vein.left_hepatic_vein': { where: 'Within the left part of the liver', from: 'Inferior vena cava', to: 'Left part of the liver (segments II and III, with part of IV)' },

  // ================= PELVIS =================
  'organ.urinary_bladder': {
    where: 'In the lesser pelvis behind the pubic bones when empty; rises into the abdomen as it fills',
    relations: 'Ureters enter its posterolateral angles; its neck leads into the urethra',
    supply: 'Superior and inferior vesical arteries (internal iliac artery)',
    fn: 'Stores urine; the detrusor contracts under parasympathetic control (pelvic splanchnic nerves, S2–S4)'
  },
  'artery.internal_iliac_artery': {
    where: 'Descends into the pelvis from the common iliac bifurcation at the level of the sacro-iliac joint',
    from: 'Common iliac artery',
    to: 'Pelvic viscera, pelvic walls, gluteal region, perineum and the medial thigh (obturator artery)'
  },
  'artery.external_iliac_artery': {
    where: 'Runs along the medial border of psoas major to pass beneath the inguinal ligament midway between the anterior superior iliac spine and the pubic symphysis, where it becomes the femoral artery',
    from: 'Common iliac artery',
    to: 'Lower limb; inferior epigastric and deep circumflex iliac arteries'
  },
  'vein.right_common_iliac_vein': { where: 'Short and nearly vertical; unites with the left common iliac vein at L5 to form the inferior vena cava', from: 'Inferior vena cava', to: 'Right lower limb and pelvis (internal + external iliac veins)' },
  'vein.left_common_iliac_vein': { where: 'Longer and more oblique; crosses behind the right common iliac artery to join the right common iliac vein at L5', from: 'Inferior vena cava', to: 'Left lower limb and pelvis (internal + external iliac veins)' },

  // ================= UPPER LIMB =================
  'artery.axillary_artery': {
    where: 'From the lateral border of the first rib to the inferior border of teres major; divided into three parts by pectoralis minor',
    from: 'Subclavian artery',
    to: 'Superior thoracic, thoraco-acromial, lateral thoracic, subscapular, and anterior and posterior circumflex humeral arteries; continues as the brachial artery'
  },
  'artery.brachial_artery': {
    where: 'From the inferior border of teres major down the medial side of the arm with the median nerve, to the cubital fossa, where it divides opposite the neck of the radius',
    from: 'Axillary artery',
    to: 'Deep brachial and ulnar collateral arteries; ends as the radial and ulnar arteries; the artery used to measure blood pressure'
  },
  'artery.deep_brachial_artery': {
    where: 'Accompanies the radial nerve in the radial groove of the humerus',
    from: 'Brachial artery',
    to: 'Posterior arm (triceps brachii) and the elbow anastomosis (middle and radial collateral arteries)'
  },
  'artery.radial_artery': {
    where: 'Lateral forearm under brachioradialis; its pulse is felt at the distal radius lateral to the flexor carpi radialis tendon; crosses the anatomical snuffbox',
    from: 'Brachial artery',
    to: 'Lateral forearm (radial recurrent artery) and the hand; forms most of the deep palmar arch'
  },
  'artery.ulnar_artery': {
    where: 'Medial forearm deep to pronator teres and flexor carpi ulnaris, joined distally by the ulnar nerve; enters the hand superficial to the flexor retinaculum',
    from: 'Brachial artery',
    to: 'Common interosseous artery and the medial forearm; forms most of the superficial palmar arch'
  },
  'artery.superficial_palmar_arterial_arch': {
    where: 'Across the palm deep to the palmar aponeurosis, superficial to the long flexor tendons, at about the level of the distal border of the extended thumb',
    from: 'Ulnar artery',
    to: 'Common palmar digital arteries; mainly the ulnar artery, completed by the superficial palmar branch of the radial artery'
  },
  'artery.deep_palmar_arch': {
    where: 'Across the palm deep to the long flexor tendons, at about the level of the metacarpal bases',
    from: 'Radial artery',
    to: 'Palmar metacarpal arteries; mainly the radial artery, completed by the deep branch of the ulnar artery'
  },
  'vein.cephalic_vein': {
    where: 'From the lateral dorsal venous network up the lateral forearm and arm, then in the deltopectoral groove; pierces the clavipectoral fascia',
    from: 'Axillary vein',
    to: 'Superficial lateral (radial) side of the upper limb'
  },
  'vein.basilic_vein': {
    where: 'Up the medial forearm and arm; pierces the deep fascia in the middle of the arm and joins the brachial veins to form the axillary vein',
    from: 'Axillary vein',
    to: 'Superficial medial (ulnar) side of the upper limb'
  },
  'vein.median_cubital_vein': {
    where: 'Crosses the cubital fossa obliquely; the bicipital aponeurosis separates it from the brachial artery and median nerve',
    from: 'Basilic vein',
    to: 'Connects the cephalic vein to the basilic vein; the usual site for venipuncture'
  },
  'vein.axillary_vein': {
    where: 'From the inferior border of teres major (union of the basilic and brachial veins) to the lateral border of the first rib',
    from: 'Subclavian vein',
    to: 'Upper limb; receives the cephalic vein'
  },
  'vein.subclavian_vein': {
    where: 'From the lateral border of the first rib, passing anterior to scalenus anterior (the subclavian artery is posterior to it)',
    from: 'Brachiocephalic vein',
    to: 'Upper limb; joins the internal jugular vein behind the medial end of the clavicle (the venous angle)'
  },
  'connective.flexor_retinaculum_of_wrist': {
    where: 'Strong band across the front of the carpus, from the scaphoid and trapezium laterally to the pisiform and hook of the hamate medially',
    fn: 'Forms the roof of the carpal tunnel, through which the median nerve and the long flexor tendons pass (compression causes carpal tunnel syndrome)'
  },
  'connective.interosseous_membrane_of_forearm': {
    where: 'Between the interosseous borders of the radius and ulna; most fibres run inferomedially from the radius to the ulna',
    fn: 'Binds the bones, gives attachment to deep forearm muscles and transmits force from the radius to the ulna'
  },

  // ================= LOWER LIMB =================
  'artery.femoral_artery': {
    where: 'Begins deep to the inguinal ligament at the mid-inguinal point (pulse); lateral to the femoral vein in the femoral triangle, then in the adductor canal; becomes the popliteal artery at the adductor hiatus',
    from: 'External iliac artery',
    to: 'Deep femoral artery (to most of the thigh), superficial epigastric, superficial circumflex iliac, external pudendal and descending genicular arteries'
  },
  'artery.lateral_circumflex_femoral_artery': {
    where: 'Passes laterally deep to sartorius and rectus femoris; ascending, transverse and descending branches',
    from: 'Deep femoral artery (sometimes the femoral artery)',
    to: 'Anterior and lateral thigh and the hip; the deep femoral artery itself is not separately modelled'
  },
  'artery.popliteal_artery': {
    where: 'From the adductor hiatus through the popliteal fossa, its deepest structure, to the inferior border of popliteus',
    from: 'Femoral artery',
    to: 'Genicular arteries (knee anastomosis) and sural arteries; ends as the anterior and posterior tibial arteries'
  },
  'artery.anterior_tibial_artery': {
    where: 'Passes above the interosseous membrane into the anterior compartment and descends on it with the deep fibular nerve',
    from: 'Popliteal artery',
    to: 'Anterior compartment of the leg; continues as the dorsalis pedis artery at the ankle'
  },
  'artery.posterior_tibial_artery': {
    where: 'Descends in the posterior compartment deep to soleus; its pulse is felt behind the medial malleolus',
    from: 'Popliteal artery',
    to: 'Posterior and (via the fibular artery) lateral compartments; divides under the flexor retinaculum into the medial and lateral plantar arteries'
  },
  'artery.dorsalis_pedis_artery': {
    where: 'On the dorsum of the foot, lateral to the extensor hallucis longus tendon, where its pulse is felt',
    from: 'Anterior tibial artery',
    to: 'Lateral tarsal and arcuate arteries; its deep plantar artery joins the plantar arch'
  },
  'vein.great_saphenous_vein': {
    where: 'From the medial end of the dorsal venous arch, anterior to the medial malleolus, up the medial leg, posterior to the medial femoral condyle, and up the medial thigh',
    from: 'Femoral vein',
    to: 'Superficial medial leg and thigh; enters the femoral vein through the saphenous opening about 3–4 cm inferolateral to the pubic tubercle; used for bypass grafts'
  },
  'vein.small_saphenous_vein': {
    where: 'From the lateral end of the dorsal venous arch, posterior to the lateral malleolus, up the middle of the calf with the sural nerve',
    from: 'Popliteal vein',
    to: 'Superficial posterolateral leg; ends in the popliteal fossa'
  },
  'vein.femoral_vein': {
    where: 'Continues the popliteal vein at the adductor hiatus; medial to the femoral artery in the femoral triangle; becomes the external iliac vein deep to the inguinal ligament',
    from: 'External iliac vein',
    to: 'Lower limb; receives the deep femoral and great saphenous veins'
  },
  'vein.popliteal_vein': {
    where: 'Formed at the inferior border of popliteus by the union of the tibial veins; superficial to the popliteal artery in the popliteal fossa',
    from: 'Femoral vein',
    to: 'Leg and knee; receives the small saphenous vein'
  },
  'vein.deep_femoral_vein': {
    where: 'Accompanies the deep femoral artery in the thigh',
    from: 'Femoral vein',
    to: 'Deep thigh (perforating veins)'
  },
  'connective.iliotibial_tract': {
    where: 'Thickened lateral part of the fascia lata, from the iliac tubercle to the anterolateral tubercle of the tibia',
    fn: 'Receives tensor fasciae latae and part of gluteus maximus; stabilizes the hip and the extended knee'
  },
  'connective.calcaneal_tendon': {
    where: 'Common tendon of gastrocnemius and soleus (triceps surae) at the back of the ankle, inserting on the calcaneal tuberosity',
    fn: 'Plantarflexes the foot; tapping it tests the ankle reflex (S1–S2); the thickest and strongest tendon in the body'
  },
  'connective.interosseous_membrane_of_leg': {
    where: 'Between the interosseous borders of the tibia and fibula',
    fn: 'Binds the bones, separates the anterior and posterior compartments and gives attachment to muscles; the anterior tibial vessels pass above it'
  },
  'connective.long_plantar_ligament': {
    where: 'Sole of the foot, from the plantar surface of the calcaneus to the cuboid and the bases of the lateral metatarsals',
    fn: 'Supports the lateral longitudinal arch; converts the groove of the cuboid into a tunnel for the fibularis longus tendon'
  },

  // ================= HEAD & NECK =================
  'artery.internal_carotid_artery': {
    where: 'Ascends in the carotid sheath without branches in the neck; enters the skull through the carotid canal and runs through the cavernous sinus',
    from: 'Common carotid artery',
    to: 'Ophthalmic, posterior communicating, anterior choroidal, anterior cerebral and middle cerebral arteries (brain and orbit)'
  },
  'artery.vertebral_artery': {
    where: 'Ascends through the transverse foramina of C6–C1 and enters the skull through the foramen magnum; joins its partner at the lower border of the pons to form the basilar artery',
    from: 'Subclavian artery',
    to: 'Spinal arteries, posterior inferior cerebellar artery, and the basilar artery'
  },
  'artery.inferior_thyroid_artery': {
    where: 'Ascends, then loops medially behind the carotid sheath to the lower pole of the thyroid gland; closely related to the recurrent laryngeal nerve',
    from: 'Thyrocervical trunk',
    to: 'Thyroid and parathyroid glands, larynx, trachea and esophagus'
  },
  'vein.internal_jugular_vein': {
    where: 'Begins at the jugular foramen and descends in the carotid sheath lateral to the carotid arteries; ends behind the sternal end of the clavicle',
    from: 'Brachiocephalic vein',
    to: 'Brain, face and neck; joins the subclavian vein to form the brachiocephalic vein'
  },
  'organ.cornea': {
    where: 'Transparent anterior sixth of the outer fibrous layer of the eyeball',
    relations: 'Continuous with the sclera at the corneoscleral junction (limbus); avascular',
    fn: 'Main refracting surface of the eye; very sensitive (ophthalmic nerve via long ciliary nerves — the afferent limb of the corneal reflex)'
  },
  'organ.sclera': {
    where: 'Opaque posterior five-sixths of the outer fibrous layer of the eyeball',
    relations: 'The extra-ocular muscles insert into it; the optic nerve pierces it posteriorly',
    fn: 'Gives the eyeball its shape and protects it'
  },
  'organ.choroid': {
    where: 'Vascular layer between the sclera and the retina in the posterior eye',
    supply: 'Short posterior ciliary arteries (ophthalmic artery)',
    fn: 'Nourishes the outer layers of the retina'
  },
  'organ.corona_ciliaris': {
    where: 'Ring-shaped ciliary body between the choroid and the iris (the ciliary processes)',
    relations: 'Attached to the lens by the zonular fibres (suspensory ligament); contains the ciliary muscle (parasympathetic, CN III via the ciliary ganglion)',
    fn: 'Accommodation (contraction lets the lens round up for near vision) and production of aqueous humor'
  },
  'organ.iris': {
    where: 'Contractile diaphragm in front of the lens, surrounding the pupil',
    relations: 'Sphincter pupillae (parasympathetic, CN III) constricts; dilator pupillae (sympathetic) dilates',
    fn: 'Controls the size of the pupil'
  },
  'organ.lens': {
    where: 'Transparent biconvex structure behind the iris and in front of the vitreous body',
    relations: 'Suspended from the ciliary body by the zonular fibres (suspensory ligament)',
    fn: 'Fine focusing (accommodation); clouding is a cataract'
  },
  'organ.retina': {
    where: 'Inner, neural layer of the eyeball',
    relations: 'The optic disc (blind spot) lies medially; the macula with its fovea, lateral to the disc, gives the sharpest vision',
    supply: 'Central retinal artery (from the ophthalmic artery) for the inner layers; choroid for the outer layers',
    fn: 'Converts light into nerve signals (rods and cones)'
  },
  'organ.vitreous_body': {
    where: 'Transparent gel filling the eyeball behind the lens (about four-fifths of its volume)',
    fn: 'Transmits light and holds the retina in place'
  },
  'organ.lacrimal_gland': {
    where: 'Superolateral orbit, in the lacrimal fossa of the frontal bone',
    relations: 'Secretomotor (parasympathetic) supply arises from the facial nerve via the pterygopalatine ganglion and reaches the gland through the zygomatic and lacrimal nerves',
    fn: 'Secretes tears'
  },
  'organ.nasolacrimal_duct': {
    where: 'Runs from the lacrimal sac down through the nasolacrimal canal',
    relations: 'Opens into the inferior nasal meatus',
    fn: 'Drains tears into the nose'
  },
  'nerve.optic_nerve': {
    where: 'From the back of the eyeball through the optic canal (with the ophthalmic artery) to the optic chiasm',
    from: 'Retina',
    to: 'Vision (CN II, special sensory); developmentally part of the CNS, wrapped in meninges'
  },
  'nerve.ophthalmic_nerve': {
    where: 'Runs in the lateral wall of the cavernous sinus; divides into the lacrimal, frontal and nasociliary nerves, which enter the orbit through the superior orbital fissure',
    from: 'Trigeminal nerve (CN V)',
    to: 'Sensation from the eyeball (cornea), upper eyelid, forehead, scalp and dorsum of the nose (CN V1)'
  },
  'nerve.frontal_nerve': {
    where: 'Runs forward in the orbit on levator palpebrae superioris, outside the common tendinous ring',
    from: 'Ophthalmic nerve',
    to: 'Divides into the supra-orbital and supratrochlear nerves; the largest branch of CN V1'
  },
  'nerve.supra_orbital_nerve': {
    where: 'Leaves the orbit through the supra-orbital notch or foramen',
    from: 'Frontal nerve',
    to: 'Sensation from the upper eyelid, forehead and scalp up to the vertex'
  },
  'nerve.supratrochlear_nerve': {
    where: 'Leaves the orbit medial to the supra-orbital nerve, above the trochlea',
    from: 'Frontal nerve',
    to: 'Sensation from the medial upper eyelid and medial forehead'
  },
  'nerve.lacrimal_nerve': {
    where: 'Runs along the upper border of the lateral rectus; enters the orbit outside the common tendinous ring',
    from: 'Ophthalmic nerve',
    to: 'Sensation from the lacrimal gland region, conjunctiva and lateral upper eyelid; carries secretomotor fibres (from the facial nerve) to the lacrimal gland'
  },
  'nerve.nasociliary_nerve': {
    where: 'Enters the orbit within the common tendinous ring and crosses over the optic nerve medially',
    from: 'Ophthalmic nerve',
    to: 'Long ciliary nerves (cornea; sympathetic fibres to the dilator pupillae), ethmoidal and infratrochlear nerves; sensory root of the ciliary ganglion'
  },
  'nerve.trochlear_nerve': {
    where: 'Emerges from the dorsal midbrain below the inferior colliculus (the only cranial nerve to leave the brainstem dorsally); enters the orbit through the superior orbital fissure outside the common tendinous ring',
    from: 'Midbrain',
    to: 'Superior oblique muscle (CN IV)'
  },
  'nerve.superior_branch_of_oculomotor_nerve': {
    where: 'Enters the orbit within the common tendinous ring',
    from: 'Oculomotor nerve (CN III)',
    to: 'Superior rectus and levator palpebrae superioris'
  },
  'nerve.inferior_branch_of_oculomotor_nerve': {
    where: 'Enters the orbit within the common tendinous ring',
    from: 'Oculomotor nerve (CN III)',
    to: 'Medial rectus, inferior rectus and inferior oblique; carries preganglionic parasympathetic fibres to the ciliary ganglion'
  },
  'nerve.ciliary_ganglion': {
    where: 'Small parasympathetic ganglion near the apex of the orbit, between the optic nerve and the lateral rectus',
    from: 'Oculomotor nerve (CN III)',
    to: 'Postganglionic fibres via the short ciliary nerves to the sphincter pupillae and ciliary muscle (pupil constriction and accommodation)'
  },
  'connective.thyroid_cartilage': {
    where: 'Largest laryngeal cartilage, at about C4–C5; two laminae meet anteriorly at the laryngeal prominence (Adam’s apple)',
    fn: 'Shields the larynx; the vocal ligaments attach to the inside of its angle'
  },
  'connective.cricoid_cartilage': {
    where: 'Signet-ring-shaped cartilage at C6, below the thyroid cartilage; the trachea begins at its inferior border',
    fn: 'The only complete cartilaginous ring of the airway; supports the arytenoid cartilages'
  },
  'connective.arytenoid_cartilage': {
    where: 'Paired pyramidal cartilages on the upper border of the cricoid lamina',
    fn: 'The vocal process anchors the vocal ligament; the muscular process receives the posterior and lateral crico-arytenoid muscles, so movement of the arytenoids opens and closes the vocal folds'
  },
  'organ.epiglottis': {
    where: 'Leaf-shaped elastic cartilage behind the root of the tongue, attached to the inside of the thyroid cartilage',
    relations: 'Forms the anterior boundary of the laryngeal inlet',
    fn: 'Folds back over the laryngeal inlet during swallowing'
  },
  'connective.thyrohyoid_membrane': {
    where: 'Between the hyoid bone and the superior border of the thyroid cartilage',
    fn: 'Suspends the larynx from the hyoid; pierced by the internal laryngeal nerve and the superior laryngeal artery'
  },
  'connective.median_cricothyroid_ligament': {
    where: 'Between the arch of the cricoid cartilage and the inferior border of the thyroid cartilage, in the midline',
    fn: 'Site of emergency cricothyrotomy'
  },
  'organ.tongue': {
    where: 'Floor of the mouth and anterior wall of the oropharynx',
    relations: 'Muscles supplied by the hypoglossal nerve (CN XII), except palatoglossus (vagus)',
    supply: 'Lingual artery',
    fn: 'Taste, chewing, swallowing and speech. Anterior two-thirds: touch via the lingual nerve (CN V3), taste via the chorda tympani (CN VII); posterior third: glossopharyngeal nerve (CN IX)'
  },
  'organ.submandibular_gland': {
    where: 'Submandibular triangle, wrapping around the posterior border of mylohyoid',
    relations: 'Its duct opens on the sublingual papilla beside the frenulum of the tongue',
    supply: 'Facial artery (submental branch)',
    fn: 'Secretes saliva; secretomotor fibres from the facial nerve (chorda tympani) relay in the submandibular ganglion'
  },
  'organ.sublingual_gland': {
    where: 'Floor of the mouth beneath the sublingual fold, between the mandible and genioglossus',
    relations: 'Opens by many small ducts onto the sublingual fold',
    fn: 'Secretes saliva; secretomotor fibres from the facial nerve (chorda tympani) via the submandibular ganglion'
  },
  'organ.external_ear': {
    where: 'Auricle (elastic cartilage covered with skin) and the external acoustic meatus',
    relations: 'Sensory supply: great auricular nerve, auriculotemporal nerve (CN V3), auricular branch of the vagus and the facial nerve',
    fn: 'Collects sound and conducts it to the tympanic membrane'
  },

  // ================= BACK & THORACIC WALL =================
  'connective.intervertebral_disks': {
    where: 'Between adjacent vertebral bodies from C2–C3 to L5–S1 (there is none between the atlas and axis)',
    fn: 'Shock absorbers made of an outer anulus fibrosus and an inner nucleus pulposus; herniation is usually posterolateral, most often at L4–L5 or L5–S1'
  },
  'connective.costal_cartilages': {
    where: 'Hyaline cartilage extending the anterior ends of the ribs',
    fn: 'Cartilages 1–7 join the sternum; 8–10 join the cartilage above to form the costal margin; 11 and 12 end free. Their elasticity allows the thorax to move in breathing'
  },
  'connective.linea_alba': {
    where: 'Midline fibrous band from the xiphoid process to the pubic symphysis',
    fn: 'Formed by the interlacing aponeuroses of the anterolateral abdominal muscles; contains the umbilical ring'
  },

  // ================= NEURO: cerebral cortex =================
  'cns.precentral_gyrus': { where: 'Frontal lobe, immediately anterior to the central sulcus', supply: 'Middle cerebral artery (lateral surface: face and upper limb) and anterior cerebral artery (medial surface: lower limb)', fn: 'Primary motor cortex: voluntary movement of the opposite side of the body (motor homunculus)' },
  'cns.postcentral_gyrus': { where: 'Parietal lobe, immediately posterior to the central sulcus', supply: 'Middle cerebral artery (lateral surface) and anterior cerebral artery (medial surface)', fn: 'Primary somatosensory cortex: touch, position, pain and temperature from the opposite side of the body' },
  'cns.superior_frontal_gyrus': { where: 'Frontal lobe, the uppermost of the three horizontal frontal gyri, extending onto the medial surface', supply: 'Anterior cerebral artery', fn: 'Contains the supplementary motor area (medially); executive functions' },
  'cns.middle_frontal_gyrus': { where: 'Frontal lobe, between the superior and inferior frontal sulci', supply: 'Middle cerebral artery', fn: 'Prefrontal association cortex; the frontal eye field lies in its posterior part' },
  'cns.inferior_frontal_gyrus': { where: 'Frontal lobe, below the inferior frontal sulcus, above the lateral sulcus', supply: 'Middle cerebral artery', fn: 'In the dominant hemisphere its opercular and triangular parts form Broca’s area (speech production)' },
  'cns.superior_temporal_gyrus': { where: 'Temporal lobe, just below the lateral sulcus', supply: 'Middle cerebral artery', fn: 'Its upper surface carries the primary auditory cortex (transverse temporal gyri); its posterior part in the dominant hemisphere is Wernicke’s area (language comprehension)' },
  'cns.middle_temporal_gyrus': { where: 'Temporal lobe, between the superior and inferior temporal sulci', supply: 'Middle cerebral artery', fn: 'Association cortex (language and visual motion processing)' },
  'cns.inferior_temporal_gyrus': { where: 'Temporal lobe, along its inferolateral margin', supply: 'Middle and posterior cerebral arteries', fn: 'Higher visual processing (object and face recognition)' },
  'cns.superior_parietal_lobule': { where: 'Parietal lobe, above the intraparietal sulcus, behind the postcentral gyrus', supply: 'Anterior and middle cerebral arteries', fn: 'Somatosensory association; spatial orientation and body image' },
  'cns.supramarginal_gyrus': { where: 'Inferior parietal lobule, arching around the posterior end of the lateral sulcus', supply: 'Middle cerebral artery', fn: 'Somatosensory association; language (phonological processing) in the dominant hemisphere' },
  'cns.angular_gyrus': { where: 'Inferior parietal lobule, arching around the end of the superior temporal sulcus', supply: 'Middle cerebral artery', fn: 'Reading, writing and calculation in the dominant hemisphere (lesions cause alexia and agraphia)' },
  'cns.occipital_lobe': { where: 'Posterior pole of each cerebral hemisphere, above the tentorium cerebelli', supply: 'Posterior cerebral artery', fn: 'Vision: the primary visual cortex lies along the calcarine sulcus on its medial surface' },
  'cns.insula': { where: 'Deep within the lateral sulcus, covered by the frontal, parietal and temporal opercula', supply: 'Middle cerebral artery (insular branches)', fn: 'Taste, visceral and interoceptive sensation, emotion' },
  'cns.cingulate_gyrus': { where: 'Medial surface of the hemisphere, arching above the corpus callosum', supply: 'Anterior cerebral artery', fn: 'Part of the limbic system: emotion, motivation and the affective response to pain' },

  // ================= NEURO: deep structures =================
  'cns.thalamus': { where: 'Paired ovoid masses forming the lateral walls of the third ventricle', supply: 'Branches of the posterior cerebral and posterior communicating arteries', fn: 'Relay and integration station: all sensory pathways except smell, and motor loops, pass through it to the cortex' },
  'cns.hypothalamus': { where: 'Below the thalamus, forming the floor and lower lateral walls of the third ventricle; includes the mammillary bodies, tuber cinereum and infundibulum', supply: 'Branches of the arterial circle (circle of Willis)', fn: 'Controls the autonomic and endocrine (pituitary) systems: temperature, hunger, thirst, water balance, circadian rhythm' },
  'cns.caudate_nucleus': { where: 'C-shaped nucleus following the lateral ventricle; its head bulges into the anterior horn', supply: 'Medial and lateral striate arteries (anterior and middle cerebral)', fn: 'Basal nucleus (with the putamen forms the striatum): planning and learning of movement, cognition' },
  'cns.putamen': { where: 'Lateral part of the lentiform nucleus, lateral to the globus pallidus and internal capsule', supply: 'Lateral striate (lenticulostriate) arteries from the middle cerebral artery', fn: 'Basal nucleus (part of the striatum): control of movement' },
  'cns.globus_pallidus': { where: 'Medial part of the lentiform nucleus, between the putamen and the internal capsule', supply: 'Lenticulostriate and anterior choroidal arteries', fn: 'Main output nucleus of the basal nuclei' },
  'cns.internal_capsule': { where: 'V-shaped sheet of white matter between the caudate nucleus and thalamus (medially) and the lentiform nucleus (laterally)', supply: 'Lenticulostriate arteries (middle cerebral) and the anterior choroidal artery', fn: 'Carries corticospinal (posterior limb), corticobulbar and thalamocortical fibres; a small infarct here causes contralateral hemiplegia' },
  'cns.hippocampus': { where: 'Medial temporal lobe, in the floor of the inferior (temporal) horn of the lateral ventricle', supply: 'Posterior cerebral and anterior choroidal arteries', fn: 'Forming new memories (consolidation); its output leaves via the fornix' },
  'cns.amygdala': { where: 'Medial temporal lobe, anterior to the hippocampus at the tip of the inferior horn', supply: 'Anterior choroidal artery', fn: 'Emotion (especially fear) and emotional memory' },
  'cns.corpus_callosum': { where: 'Midline, forming the roof of the lateral ventricles; parts: rostrum, genu, body, splenium', supply: 'Anterior cerebral (pericallosal) arteries; the splenium by the posterior cerebral artery', fn: 'Largest commissure: connects the two cerebral hemispheres' },
  'cns.fornix_of_forebrain': { where: 'C-shaped tract arching beneath the corpus callosum from the hippocampus to the mammillary bodies', supply: 'Anterior and posterior cerebral arteries', fn: 'Main output tract of the hippocampus (memory circuit)' },

  // ================= NEURO: ventricles =================
  'cns.lateral_ventricle': { where: 'C-shaped cavity in each cerebral hemisphere with anterior, posterior and inferior horns and a body', fn: 'Contains CSF made by its choroid plexus; drains through the interventricular foramen into the third ventricle' },
  'cns.interventricular_foramen': { where: 'Opening between each lateral ventricle and the third ventricle', fn: 'Passes CSF from the lateral ventricles to the third ventricle' },
  'cns.third_ventricle': { where: 'Midline slit between the two thalami', fn: 'Passes CSF through the cerebral aqueduct to the fourth ventricle' },
  'cns.cerebral_aqueduct': { where: 'Narrow channel through the midbrain', fn: 'Connects the third and fourth ventricles; its stenosis causes hydrocephalus' },
  'cns.fourth_ventricle': { where: 'Between the pons and medulla (anteriorly) and the cerebellum (posteriorly)', fn: 'CSF leaves it into the subarachnoid space through the median and lateral apertures; continues as the central canal' },
  'cns.choroid_plexus_of_cerebral_hemisphere': { where: 'Vascular fringes in the lateral ventricles (also in the third and fourth ventricles)', fn: 'Secrete cerebrospinal fluid' },
  'cns.central_canal_of_spinal_cord': { where: 'Runs through the centre of the spinal cord from the fourth ventricle (the spinal cord itself is not modelled)', fn: 'CSF-filled remnant of the neural tube lumen; often partly obliterated in adults' },

  // ================= NEURO: brainstem, cerebellum, glands =================
  'cns.midbrain': { where: 'Uppermost part of the brainstem, passing through the tentorial notch', supply: 'Posterior cerebral and superior cerebellar arteries', fn: 'Contains the nuclei of CN III and IV, the cerebral peduncles (descending motor fibres) and the tectum (colliculi); the aqueduct runs through it' },
  'cns.pons': { where: 'Brainstem between the midbrain and medulla, anterior to the cerebellum', supply: 'Pontine branches of the basilar artery', fn: 'Relays cortex to cerebellum (via the middle cerebellar peduncles); CN V emerges from it and CN VI–VIII at its lower border' },
  'cns.medulla_oblongata': { where: 'Lowest part of the brainstem, continuous with the spinal cord at the foramen magnum', supply: 'Vertebral, anterior spinal and posterior inferior cerebellar arteries', fn: 'Contains the pyramids (corticospinal decussation), the cardiovascular and respiratory centres and the nuclei of CN IX–XII' },
  'cns.cerebellum': { where: 'Posterior cranial fossa, behind the pons and medulla, beneath the tentorium cerebelli', supply: 'Superior cerebellar, anterior inferior and posterior inferior cerebellar arteries', fn: 'Coordination, balance and motor learning on the same side of the body' },
  'cns.superior_colliculus': { where: 'Upper pair of rounded elevations on the dorsal midbrain (tectum)', fn: 'Visual reflexes: orienting the eyes and head' },
  'cns.inferior_colliculus': { where: 'Lower pair of rounded elevations on the dorsal midbrain (tectum)', fn: 'Relay in the auditory pathway' },
  'cns.mammillary_body': { where: 'Paired rounded eminences on the inferior surface of the hypothalamus', fn: 'Receive the fornix; part of the memory circuit (damaged in Wernicke–Korsakoff syndrome)' },
  'organ.pituitary_gland': {
    where: 'In the hypophysial fossa of the sella turcica (sphenoid bone), attached to the hypothalamus by the infundibulum',
    relations: 'The optic chiasm lies above it (tumours cause bitemporal hemianopia), the cavernous sinuses on each side and the sphenoid sinus below',
    supply: 'Superior and inferior hypophysial arteries (internal carotid artery)',
    fn: 'Anterior lobe: GH, ACTH, TSH, FSH, LH, prolactin; posterior lobe releases ADH and oxytocin made in the hypothalamus'
  },
  'organ.pineal_body': {
    where: 'Small gland at the posterior wall of the third ventricle, above the superior colliculi',
    fn: 'Secretes melatonin (circadian rhythm)'
  },

  // ================= NEURO: arteries =================
  'artery.basilar_artery': {
    where: 'Runs up the groove on the anterior surface of the pons',
    from: 'Vertebral arteries',
    to: 'Anterior inferior cerebellar, pontine and superior cerebellar arteries; ends at the upper border of the pons by dividing into the two posterior cerebral arteries'
  },
  'artery.anterior_cerebral_artery': {
    where: 'Runs forward and up in the longitudinal fissure, arching over the corpus callosum',
    from: 'Internal carotid artery',
    to: 'Medial surface of the frontal and parietal lobes, including the motor and sensory areas for the lower limb; linked to its partner by the anterior communicating artery'
  },
  'artery.middle_cerebral_artery': {
    where: 'Runs laterally into the lateral sulcus and over the insula',
    from: 'Internal carotid artery',
    to: 'Most of the lateral surface of the hemisphere (motor and sensory areas for the face and upper limb, speech areas); lenticulostriate branches to the basal nuclei and internal capsule'
  },
  'artery.posterior_cerebral_artery': {
    where: 'Curves around the midbrain to the inferior and medial surfaces of the occipital and temporal lobes',
    from: 'Basilar artery',
    to: 'Occipital lobe (visual cortex), inferior temporal lobe, thalamus and midbrain'
  },
  'artery.anterior_communicating_artery': {
    where: 'Short vessel across the anterior end of the longitudinal fissure',
    from: 'Anterior cerebral arteries',
    to: 'Joins the two anterior cerebral arteries, completing the front of the arterial circle (circle of Willis); a common site of aneurysms'
  },
  'artery.posterior_communicating_artery': {
    where: 'Runs back beside the optic tract and the oculomotor nerve',
    from: 'Internal carotid artery',
    to: 'Joins the internal carotid to the posterior cerebral artery on each side of the arterial circle (circle of Willis); an aneurysm here can compress CN III'
  },
  // ================= NERVES (Z-Anatomy models, v1.3) =================
  // ---- brachial plexus: roots, trunks, divisions, cords ----
  'nerve.roots_of_brachial_plexus': {
    where: 'Anterior rami of C5–T1 emerging between scalenus anterior and scalenus medius',
    from: 'Anterior rami of C5–T1',
    to: 'Unite to form the three trunks; the dorsal scapular (C5) and long thoracic (C5–C7) nerves arise directly from the roots'
  },
  'nerve.superior_trunk_of_brachial_plexus': {
    where: 'Posterior triangle of the neck, the uppermost of the three trunks',
    from: 'C5 and C6 roots',
    to: 'Divides into anterior and posterior divisions; gives the suprascapular nerve and the nerve to subclavius'
  },
  'nerve.middle_trunk_of_brachial_plexus': {
    where: 'Posterior triangle of the neck, between the superior and inferior trunks',
    from: 'C7 root',
    to: 'Divides into anterior and posterior divisions'
  },
  'nerve.inferior_trunk_of_brachial_plexus': {
    where: 'Lies on the first rib, posterior to the subclavian artery',
    from: 'C8 and T1 roots',
    to: 'Divides into anterior and posterior divisions'
  },
  'nerve.anterior_division_of_superior_trunk_of_brachial_plexus': {
    where: 'Behind the clavicle',
    from: 'Superior trunk',
    to: 'Joins the anterior division of the middle trunk to form the lateral cord'
  },
  'nerve.anterior_division_of_middle_trunk_of_brachial_plexus': {
    where: 'Behind the clavicle',
    from: 'Middle trunk',
    to: 'Joins the anterior division of the superior trunk to form the lateral cord'
  },
  'nerve.anterior_division_of_inferior_trunk_of_brachial_plexus': {
    where: 'Behind the clavicle',
    from: 'Inferior trunk',
    to: 'Continues as the medial cord'
  },
  'nerve.posterior_division_of_inferior_trunk_of_brachial_plexus': {
    where: 'Behind the clavicle',
    from: 'Inferior trunk',
    to: 'Joins the posterior divisions of the superior and middle trunks to form the posterior cord'
  },
  'nerve.posterior_cord_of_brachial_plexus': {
    where: 'In the axilla, posterior to the second part of the axillary artery (behind pectoralis minor)',
    from: 'Posterior divisions of all three trunks',
    to: 'Upper and lower subscapular, thoracodorsal, axillary and radial nerves'
  },
  // ---- brachial plexus: terminal branches ----
  'nerve.musculocutaneous_nerve': {
    where: 'Pierces coracobrachialis, then runs between biceps brachii and brachialis; continues as the lateral antebrachial cutaneous nerve',
    from: 'Lateral cord',
    to: 'Coracobrachialis, biceps brachii and brachialis; skin of the lateral forearm'
  },
  'nerve.axillary_nerve': {
    where: 'Passes through the quadrangular space with the posterior circumflex humeral artery and winds around the surgical neck of the humerus',
    from: 'Posterior cord',
    to: 'Deltoid and teres minor; skin over the lower deltoid ("regimental badge" area)'
  },
  'nerve.radial_nerve': {
    where: 'Passes through the triangular interval, then runs in the radial (spiral) groove of the humerus with the deep brachial artery; divides into superficial and deep branches anterior to the lateral epicondyle',
    from: 'Posterior cord',
    to: 'Triceps, anconeus, brachioradialis and the extensors of the forearm (deep branch / posterior interosseous nerve); skin of the posterior arm, posterior forearm and dorsolateral hand. Midshaft humerus fracture → wrist drop'
  },
  'nerve.median_nerve': {
    where: 'Formed anterior to the axillary artery; descends with the brachial artery, enters the forearm between the heads of pronator teres and passes through the carpal tunnel',
    from: 'Lateral and medial cords',
    to: 'Most anterior forearm muscles (not flexor carpi ulnaris or the ulnar half of flexor digitorum profundus), the thenar muscles and the lateral two lumbricals; skin of the lateral palm and lateral 3½ digits. Compressed in carpal tunnel syndrome'
  },
  'nerve.ulnar_nerve': {
    where: 'Descends medial to the brachial artery, passes posterior to the medial epicondyle ("funny bone"), enters the forearm between the heads of flexor carpi ulnaris and enters the hand superficial to the flexor retinaculum (ulnar canal)',
    from: 'Medial cord',
    to: 'Flexor carpi ulnaris, the ulnar half of flexor digitorum profundus and most intrinsic muscles of the hand; skin of the medial 1½ digits'
  },
  // ---- brachial plexus: other branches ----
  'nerve.dorsal_scapular_nerve': {
    where: 'Pierces scalenus medius and runs deep to levator scapulae and the rhomboids',
    from: 'C5 root',
    to: 'Rhomboid major and rhomboid minor; often levator scapulae'
  },
  'nerve.long_thoracic_nerve': {
    where: 'Descends on the external surface of serratus anterior, posterior to the midaxillary line',
    from: 'C5–C7 roots',
    to: 'Serratus anterior (injury → winged scapula)'
  },
  'nerve.suprascapular_nerve': {
    where: 'Passes through the suprascapular notch, beneath the superior transverse scapular ligament',
    from: 'Superior trunk',
    to: 'Supraspinatus and infraspinatus; the shoulder joint'
  },
  'nerve.subclavian_nerve': {
    where: 'Descends anterior to the plexus and the subclavian artery (the nerve to subclavius)',
    from: 'Superior trunk',
    to: 'Subclavius'
  },
  'nerve.lateral_pectoral_nerve': {
    where: 'Pierces the clavipectoral fascia to reach the deep surface of pectoralis major',
    from: 'Lateral cord',
    to: 'Pectoralis major'
  },
  'nerve.medial_pectoral_nerve': {
    where: 'Passes through pectoralis minor on its way to pectoralis major',
    from: 'Medial cord',
    to: 'Pectoralis minor and pectoralis major'
  },
  'nerve.superior_subscapular_nerve': {
    where: 'Short course to the anterior surface of subscapularis (the upper subscapular nerve)',
    from: 'Posterior cord',
    to: 'Upper part of subscapularis'
  },
  'nerve.thoracodorsal_nerve': {
    where: 'Runs inferolaterally along the posterior axillary wall with the thoracodorsal artery',
    from: 'Posterior cord',
    to: 'Latissimus dorsi'
  },
  'nerve.inferior_subscapular_nerve': {
    where: 'Runs inferolaterally on subscapularis (the lower subscapular nerve)',
    from: 'Posterior cord',
    to: 'Lower part of subscapularis and teres major'
  },
  'nerve.medial_brachial_cutaneous_nerve': {
    where: 'Runs along the medial side of the axillary and brachial veins',
    from: 'Medial cord',
    to: 'Skin of the medial arm'
  },
  'nerve.medial_antebrachial_cutaneous_nerve': {
    where: 'Runs between the axillary artery and vein, then pierces the deep fascia with the basilic vein',
    from: 'Medial cord',
    to: 'Skin of the medial forearm'
  },
  // ---- lumbar plexus ----
  'nerve.ilio_inguinal_nerve': {
    where: 'Crosses quadratus lumborum and iliacus, pierces the abdominal wall and runs through the inguinal canal to the superficial inguinal ring',
    from: 'L1 anterior ramus',
    to: 'Lowest fibres of internal oblique and transversus abdominis; skin of the upper medial thigh'
  },
  'nerve.genitofemoral_nerve': {
    where: 'Emerges on the anterior surface of psoas major and descends on it',
    from: 'L1 and L2 anterior rami',
    to: 'Divides into a genital branch and a femoral branch; the femoral branch supplies skin over the femoral triangle'
  },
  'nerve.lateral_femoral_cutaneous_nerve': {
    where: 'Crosses iliacus and passes deep to the inguinal ligament just medial to the anterior superior iliac spine (compression → meralgia paresthetica)',
    from: 'L2 and L3 anterior rami',
    to: 'Skin of the anterior and lateral thigh'
  },
  'nerve.femoral_nerve': {
    where: 'Emerges from the lateral border of psoas major, descends between psoas and iliacus, and passes deep to the inguinal ligament lateral to the femoral artery (NAVeL, lateral → medial)',
    from: 'Lumbar plexus (L2–L4)',
    to: 'Iliacus, pectineus, sartorius and quadriceps femoris; skin of the anterior thigh and, via the saphenous nerve, the medial leg and foot'
  },
  'nerve.obturator_nerve': {
    where: 'Emerges from the medial border of psoas major, runs along the lateral pelvic wall and leaves the pelvis through the obturator canal',
    from: 'Lumbar plexus (L2–L4)',
    to: 'Adductor longus, adductor brevis, the adductor part of adductor magnus, gracilis and obturator externus; skin of the medial thigh'
  },
  'nerve.saphenous_nerve': {
    where: 'Descends through the adductor canal, then runs with the great saphenous vein down the medial leg',
    from: 'Femoral nerve',
    to: 'Skin of the medial leg and the medial side of the foot'
  },
  // ---- sacral plexus ----
  'nerve.superior_gluteal_nerve': {
    where: 'Leaves the pelvis through the greater sciatic foramen above piriformis and runs between gluteus medius and gluteus minimus',
    from: 'Sacral plexus (L4–S1)',
    to: 'Gluteus medius, gluteus minimus and tensor fasciae latae (injury → Trendelenburg sign)'
  },
  'nerve.sciatic_nerve': {
    where: 'Leaves the pelvis through the greater sciatic foramen below piriformis, descends deep to gluteus maximus and the long head of biceps femoris, and usually divides into the tibial and common fibular nerves above the popliteal fossa',
    from: 'Sacral plexus (L4–S3)',
    to: 'The hamstrings and the hamstring part of adductor magnus; through its tibial and common fibular divisions, every muscle below the knee'
  },
  'nerve.posterior_femoral_cutaneous_nerve': {
    where: 'Leaves the pelvis below piriformis and descends deep to the fascia lata down the middle of the back of the thigh',
    from: 'Sacral plexus (S1–S3)',
    to: 'Skin of the lower buttock, posterior thigh and popliteal fossa'
  },
  'nerve.pudendal_nerve': {
    where: 'Leaves the pelvis through the greater sciatic foramen below piriformis, hooks around the sacrospinous ligament and enters the perineum through the lesser sciatic foramen to run in the pudendal canal',
    from: 'Sacral plexus (S2–S4)',
    to: 'The main nerve of the perineum, including the external anal and external urethral sphincters'
  },
  'nerve.nerve_to_piriformis_muscle': {
    where: 'Enters the anterior (pelvic) surface of piriformis',
    from: 'Sacral plexus (S1–S2)',
    to: 'Piriformis'
  },
  'nerve.nerve_to_quadratus_femoris_muscle': {
    where: 'Leaves the pelvis below piriformis, deep to the sciatic nerve',
    from: 'Sacral plexus (L4–S1)',
    to: 'Quadratus femoris and gemellus inferior; the hip joint'
  },
  // ---- leg and foot ----
  'nerve.tibial_nerve': {
    where: 'Descends through the popliteal fossa and the posterior compartment of the leg, then passes behind the medial malleolus (tarsal tunnel), where it divides into the medial and lateral plantar nerves',
    from: 'Sciatic nerve',
    to: 'All posterior compartment muscles of the leg (gastrocnemius, soleus, plantaris, popliteus, tibialis posterior, flexor digitorum longus, flexor hallucis longus); the sole via the plantar nerves'
  },
  'nerve.common_fibular_nerve': {
    where: 'Follows the medial border of biceps femoris out of the popliteal fossa and winds around the neck of the fibula, where it divides into the superficial and deep fibular nerves (injury here → foot drop)',
    from: 'Sciatic nerve',
    to: 'Short head of biceps femoris; through its branches, the anterior and lateral compartments of the leg'
  },
  'nerve.deep_fibular_nerve': {
    where: 'Pierces extensor digitorum longus and descends on the interosseous membrane with the anterior tibial artery',
    from: 'Common fibular nerve',
    to: 'Anterior compartment (tibialis anterior, extensor hallucis longus, extensor digitorum longus, fibularis tertius) and extensor digitorum brevis; skin of the first web space'
  },
  'nerve.superficial_fibular_nerve': {
    where: 'Descends in the lateral compartment between the fibularis muscles and extensor digitorum longus, becoming cutaneous in the distal third of the leg',
    from: 'Common fibular nerve',
    to: 'Fibularis longus and fibularis brevis; skin of the distal anterolateral leg and most of the dorsum of the foot'
  },
  'nerve.sural_nerve': {
    where: 'Descends with the small saphenous vein and passes behind the lateral malleolus',
    from: 'Tibial and common fibular nerves',
    to: 'Skin of the posterolateral leg and the lateral side of the foot'
  },
  'nerve.medial_plantar_nerve': {
    where: 'Runs forward in the sole between abductor hallucis and flexor digitorum brevis',
    from: 'Tibial nerve',
    to: 'Abductor hallucis, flexor digitorum brevis, flexor hallucis brevis and the first lumbrical; skin of the medial sole and medial 3½ toes'
  },
  'nerve.lateral_plantar_nerve': {
    where: 'Runs laterally across the sole between flexor digitorum brevis and quadratus plantae',
    from: 'Tibial nerve',
    to: 'Most intrinsic muscles of the sole (quadratus plantae, abductor digiti minimi, adductor hallucis, the interossei and the lateral three lumbricals); skin of the lateral sole and lateral 1½ toes'
  },
  // ---- cranial nerves ----
  'nerve.oculomotor_nerve': {
    where: 'Emerges from the interpeduncular fossa of the midbrain, runs in the lateral wall of the cavernous sinus and enters the orbit through the superior orbital fissure within the common tendinous ring',
    from: 'Midbrain',
    to: 'Levator palpebrae superioris, superior, inferior and medial recti and inferior oblique; parasympathetic fibres to sphincter pupillae and the ciliary muscle via the ciliary ganglion (CN III)'
  },
  'nerve.trigeminal_nerve': {
    where: 'Emerges from the lateral pons; its sensory (trigeminal) ganglion lies in the trigeminal cave; divides into the ophthalmic, maxillary and mandibular nerves',
    from: 'Pons',
    to: 'Sensation from the face, scalp, eye, nose, mouth and teeth; muscles of mastication via the mandibular nerve (CN V)'
  },
  'nerve.abducens_nerve': {
    where: 'Emerges at the junction of the pons and medulla, runs a long course up the clivus and through the cavernous sinus, and enters the orbit through the superior orbital fissure within the common tendinous ring',
    from: 'Pons (pontomedullary junction)',
    to: 'Lateral rectus (CN VI)'
  },
  'nerve.facial_nerve': {
    where: 'Emerges at the pontomedullary junction, enters the internal acoustic meatus, runs in the facial canal, leaves the skull through the stylomastoid foramen and branches within the parotid gland',
    from: 'Pons (pontomedullary junction)',
    to: 'Muscles of facial expression, stapedius, the posterior belly of digastric and stylohyoid; taste from the anterior two-thirds of the tongue (chorda tympani); the lacrimal, submandibular and sublingual glands (CN VII)'
  },
  'nerve.vestibulocochlear_nerve': {
    where: 'Emerges at the cerebellopontine angle (pontomedullary junction) and enters the internal acoustic meatus with the facial nerve',
    from: 'Pons (pontomedullary junction)',
    to: 'Hearing (cochlear nerve) and balance (vestibular nerve) (CN VIII)'
  },
  'nerve.glossopharyngeal_nerve': {
    where: 'Emerges from the side of the medulla and leaves the skull through the jugular foramen',
    from: 'Medulla oblongata',
    to: 'Stylopharyngeus; general sensation and taste from the posterior third of the tongue, the pharynx, carotid sinus and carotid body; the parotid gland via the otic ganglion (CN IX)'
  },
  'nerve.right_vagus_nerve': {
    where: 'Leaves the skull through the jugular foramen, descends in the carotid sheath, crosses anterior to the right subclavian artery (giving the right recurrent laryngeal nerve, which hooks under it) and passes posterior to the root of the right lung onto the esophagus',
    from: 'Medulla oblongata',
    to: 'Pharynx and larynx (most muscles), heart, lungs and the gut as far as the left colic flexure (parasympathetic) (CN X)'
  },
  'nerve.left_vagus_nerve': {
    where: 'Leaves the skull through the jugular foramen, descends in the carotid sheath, crosses the left side of the aortic arch (giving the left recurrent laryngeal nerve, which hooks under the arch beside the ligamentum arteriosum) and passes posterior to the root of the left lung onto the esophagus',
    from: 'Medulla oblongata',
    to: 'Pharynx and larynx (most muscles), heart, lungs and the gut as far as the left colic flexure (parasympathetic) (CN X)'
  },
  'nerve.accessory_nerve': {
    where: 'Rootlets from the upper cervical cord ascend through the foramen magnum, then leave through the jugular foramen; the nerve crosses the posterior triangle of the neck',
    from: 'Upper cervical spinal cord',
    to: 'Sternocleidomastoid and trapezius (CN XI)'
  },
  'nerve.hypoglossal_nerve': {
    where: 'Emerges from the medulla between the pyramid and the olive, leaves through the hypoglossal canal and loops forward below the posterior belly of digastric into the tongue',
    from: 'Medulla oblongata',
    to: 'All intrinsic and extrinsic muscles of the tongue except palatoglossus (CN XII)'
  },
  // ---- trigeminal branches ----
  'nerve.maxillary_nerve': {
    where: 'Runs in the lateral wall of the cavernous sinus, leaves the skull through the foramen rotundum into the pterygopalatine fossa, and continues as the infra-orbital nerve',
    from: 'Trigeminal nerve (CN V)',
    to: 'Sensation from the cheek, upper lip, upper teeth, palate, nasal cavity and maxillary sinus (CN V2)'
  },
  'nerve.anterior_division_of_mandibular_nerve': {
    where: 'The smaller division of the mandibular nerve, in the infratemporal fossa just below the foramen ovale',
    from: 'Mandibular nerve (CN V3)',
    to: 'Masseter, temporalis and lateral pterygoid; the buccal nerve'
  },
  'nerve.posterior_division_of_mandibular_nerve': {
    where: 'The larger division of the mandibular nerve, in the infratemporal fossa just below the foramen ovale',
    from: 'Mandibular nerve (CN V3)',
    to: 'The auriculotemporal, lingual and inferior alveolar nerves'
  },
  'nerve.buccal_nerve': {
    where: 'Passes between the two heads of lateral pterygoid onto the surface of buccinator',
    from: 'Mandibular nerve (anterior division)',
    to: 'Skin and mucosa of the cheek (sensory only: buccinator itself is supplied by the facial nerve)'
  },
  'nerve.lingual_nerve': {
    where: 'Descends between medial pterygoid and the ramus of the mandible, then runs in the floor of the mouth close to the lower third molar; joined by the chorda tympani',
    from: 'Mandibular nerve (posterior division)',
    to: 'General sensation from the anterior two-thirds of the tongue and the floor of the mouth; carries chorda tympani fibres (taste and secretomotor)'
  },
  'nerve.inferior_alveolar_nerve': {
    where: 'Enters the mandibular foramen and runs in the mandibular canal; ends as the mental nerve',
    from: 'Mandibular nerve (posterior division)',
    to: 'The lower teeth; mylohyoid and the anterior belly of digastric (via the nerve to mylohyoid); the chin and lower lip (via the mental nerve)'
  },
  'nerve.mental_nerve': {
    where: 'Emerges from the mental foramen below the second lower premolar',
    from: 'Inferior alveolar nerve',
    to: 'Skin of the chin and the lower lip'
  },
  'nerve.nerve_to_mylohyoid_muscle': {
    where: 'Arises just before the mandibular foramen and runs in the mylohyoid groove of the mandible',
    from: 'Inferior alveolar nerve',
    to: 'Mylohyoid and the anterior belly of digastric'
  },
  'nerve.chorda_tympani': {
    where: 'Crosses the middle ear over the tympanic membrane, leaves through the petrotympanic fissure and joins the lingual nerve',
    from: 'Facial nerve (CN VII)',
    to: 'Taste from the anterior two-thirds of the tongue; preganglionic parasympathetic fibres to the submandibular and sublingual glands'
  },
  // ---- spinal cord, roots and autonomic ----
  'cns.spinal_cord': {
    where: 'In the vertebral canal from the foramen magnum to about the L1–L2 disc in adults, where it tapers as the conus medullaris; gives 31 pairs of spinal nerves',
    supply: 'One anterior and two posterior spinal arteries, reinforced by segmental medullary arteries (including the great anterior segmental medullary artery of Adamkiewicz)',
    fn: 'Carries ascending sensory and descending motor tracts; grey matter holds motor neurons (anterior horn) and sensory relay neurons (posterior horn)'
  },
  'nerve.cauda_equina': {
    where: 'Bundle of lumbar, sacral and coccygeal nerve roots in the lumbar cistern below the conus medullaris (about L2)',
    from: 'Spinal cord (conus medullaris)',
    to: 'Roots of the L2–Co1 spinal nerves: lower limbs, perineum, bladder and bowel'
  },
  'nerve.anterior_root_of_spinal_nerve': {
    where: 'Leaves the anterolateral surface of the spinal cord and joins the posterior root at the intervertebral foramen to form the spinal nerve',
    from: 'Anterior horn of the spinal cord',
    to: 'Motor (efferent) fibres; also preganglionic sympathetic fibres at T1–L2'
  },
  'nerve.posterior_root_of_spinal_nerve': {
    where: 'Enters the posterolateral surface of the spinal cord; carries the spinal (posterior root) ganglion in the intervertebral foramen',
    from: 'Spinal ganglion',
    to: 'Sensory (afferent) fibres from the body to the posterior horn'
  },
  'nerve.sympathetic_trunk': {
    where: 'Paired chain of ganglia beside the vertebral bodies from the base of the skull to the coccyx',
    from: 'Preganglionic fibres from T1–L2',
    to: 'Postganglionic fibres to every spinal nerve (grey rami communicantes), the head and neck, the thoracic viscera and, via the splanchnic nerves, the abdominal and pelvic viscera'
  },
  'nerve.intercostal_nerves': {
    where: 'Run in the costal groove of each rib between the internal and innermost intercostal muscles, below the posterior intercostal vein and artery (VAN, superior → inferior)',
    from: 'Anterior rami of T1–T11',
    to: 'The intercostal muscles, the anterolateral abdominal wall (T7–T11), and skin of the chest and abdomen'
  }
}

/** Labels per system for the facts card (field -> label). */
export function factLabels(system: string): Partial<Record<keyof StructureFacts, string>> {
  switch (system) {
    case 'artery':
      return { where: 'Course', from: 'Arises from', to: 'Supplies / branches' }
    case 'vein':
      return { where: 'Course', from: 'Drains into', to: 'Drains' }
    case 'nerve':
      return { where: 'Course', from: 'Arises from', to: 'Supplies' }
    default:
      return { where: 'Location', relations: 'Key relations', supply: 'Blood supply', fn: 'Function' }
  }
}

/** Question wording for the 'from' quiz (arteries/veins/nerves). */
export function fromQuestion(system: string): string {
  return system === 'vein' ? 'Where does the glowing vein drain?' : system === 'nerve' ? 'What does the glowing nerve arise from?' : 'What does the glowing artery arise from?'
}
