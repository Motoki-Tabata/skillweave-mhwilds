import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * `packages/data/dist/` の現行のマスターと ja の辞書を、テストから node:fs で読む。
 * 版が上がっても追従できるよう、武器・スキルの名前は辞書から引く（名前を直書きしない）。
 */
const DIST_DIR = join(import.meta.dirname, '../../../../packages/data/dist')
const MASTER_FILE = /^master-[^.]+(\.[^.]+)*\.json$/
const DICTIONARY_FILE = /\.(ja|en)\.json$/

interface RawMaster {
  version: string
  weapons: {
    id: string
    weaponType: string
    element?: { type: string; value: number }
    skills: { skillId: string; level: number }[]
    setBonusIds: unknown[]
    slots: { level: number; target: string }[]
  }[]
  skills: {
    id: string
    kind: string
    maxLevel: number
    category: string
    effectsByLevel: { value: number; weaponTypes?: string[] }[][]
  }[]
  armors: {
    id: string
    part: string
    rank: string
    skills: { skillId: string; level: number }[]
    setBonusIds: string[]
  }[]
  setBonuses: { id: string; skillId: string; thresholds: { level: number; pieces: number }[] }[]
  decorations: {
    id: string
    skills: { skillId: string; level: number }[]
    slotLevel: number
    target: string
  }[]
  charms: { skills: { skillId: string; level: number }[] }[]
}

/** 武器・防具・護石のどれにも付かず、武器スロットの装飾品からしか得られない武器スキルと、それを付けられる武器。 */
export interface DecorationOnlySkill {
  skillId: string
  /** そのスキルを持つ装飾品の名前（2つ以上。どれも武器のスロットに入る） */
  decorationNames: string[]
  /** スキル・シリーズ／グループスキルを持たず、上の装飾品がどれも入る武器スロットを持つ武器の名前（名前は一意） */
  weaponName: string
}

/** 武器の付与スキルがあって初めて満たせる、シリーズ Lv2 とグループ Lv1 の組（上位の防具のみ）。 */
export interface GrantPair {
  seriesName: string
  groupName: string
}

interface Dictionary {
  entries: Record<string, { name: string; reading?: string }>
}

export interface MasterInfo {
  version: string
  /** 辞書から ID の名前を引く。無ければ例外 */
  nameOf: (id: string) => string
  /** スキルの最大レベル。マスターに無ければ例外 */
  maxLevelOf: (skillId: string) => number
  /** スキルを持たず、シリーズ／グループスキルも持たない、マスターの先頭の武器の ID */
  plainWeaponId: string
  /** マスターの並びで先頭の、属性が 5 属性（火・水・雷・氷・龍）の武器（plan D12） */
  elementWeapon: () => { id: string; type: string; value: number }
  /** マスターの並びで先頭の、属性が状態異常（毒・麻痺・睡眠・爆破）の武器（plan D12） */
  statusWeapon: () => { id: string; type: string; value: number }
  /** 護石に入れる防具スキルのうち、名前に漢字を含み、読み（ひらがな）があり、名前が一意のもの */
  kanjiArmorSkill: () => { id: string; name: string; reading: string; maxLevel: number }
  /** 指定のスキルを持つ上位の頭の防具の名前（そのスキルのレベルが最も高いもの） */
  headArmorWithSkill: (skillId: string) => string
  /** 基の武器にできる、名前が「アーティア」で始まるマスターの武器の名前（先頭の1つ） */
  artiaWeaponName: () => string
  /** 上位の防具だけではシリーズ Lv2 とグループ Lv1 を両方は満たせず、武器の付与スキルを部位数に数えると満たせる組 */
  grantPair: () => GrantPair
  /** 武器スキルが属する分類の ID（重複なし） */
  weaponSkillCategoryIds: () => string[]
  /** 指定の武器種で、指定のスキルを指定のレベルでちょうど 1 つだけ持つ武器の名前（先頭の1つ） */
  weaponNameWithSkill: (weaponType: string, skillId: string, level: number) => string
  /** スキルの指定レベルの、`weaponTypes` を持つ効果（値と武器種の配列） */
  weaponTypeEffects: (skillId: string, level: number) => { value: number; weaponTypes: string[] }[]
  /** 装飾品からしか得られない武器スキル（マスターの並びで先頭）と、その装飾品・武器 */
  decorationOnlySkill: () => DecorationOnlySkill
}

/** 防具の部位ごとの (シリーズの部位数, グループの部位数) の選び方で、必要部位数に届く組合せがあるか。 */
function reachable(options: [number, number][][], need: [number, number]): boolean {
  let states = new Set<string>(['0,0'])
  for (const part of options) {
    const next = new Set<string>()
    for (const key of states) {
      const [s = 0, g = 0] = key.split(',').map(Number)
      for (const [ds, dg] of part)
        next.add(`${Math.min(s + ds, need[0])},${Math.min(g + dg, need[1])}`)
    }
    states = next
  }
  return states.has(`${need[0]},${need[1]}`)
}

const HAN = /\p{Script=Han}/u
const HIRAGANA = /^[ぁ-ゖー]+$/u

export function loadMasterInfo(): MasterInfo {
  const files = readdirSync(DIST_DIR).filter((f) => MASTER_FILE.test(f) && !DICTIONARY_FILE.test(f))
  const [file, ...rest] = files
  if (file === undefined || rest.length > 0) {
    throw new Error(`packages/data/dist/ のマスターがちょうど 1 つではない: [${files}]`)
  }
  const master = JSON.parse(readFileSync(join(DIST_DIR, file), 'utf8')) as RawMaster
  const dictionary = JSON.parse(
    readFileSync(join(DIST_DIR, `master-${master.version}.ja.json`), 'utf8'),
  ) as Dictionary

  const plain = master.weapons.find((w) => w.skills.length === 0 && w.setBonusIds.length === 0)
  if (plain === undefined) throw new Error('スキルを持たないマスターの武器が無い')

  const ELEMENT_TYPES = ['fire', 'water', 'thunder', 'ice', 'dragon']
  const STATUS_TYPES = ['poison', 'paralysis', 'sleep', 'blastblight']
  function firstWeaponOfElements(types: string[]): { id: string; type: string; value: number } {
    for (const weapon of master.weapons) {
      const element = weapon.element
      if (element !== undefined && types.includes(element.type)) {
        return { id: weapon.id, type: element.type, value: element.value }
      }
    }
    throw new Error(`属性が ${types} のマスターの武器が無い`)
  }

  const kanjiArmorSkill: MasterInfo['kanjiArmorSkill'] = () => {
    const names = Object.values(dictionary.entries).map((e) => e.name)
    for (const skill of master.skills) {
      const entry = dictionary.entries[skill.id]
      if (skill.kind !== 'armor' || entry?.reading === undefined) continue
      const unique = names.filter((n) => n.includes(entry.name)).length === 1
      if (unique && HAN.test(entry.name) && HIRAGANA.test(entry.reading)) {
        return { id: skill.id, name: entry.name, reading: entry.reading, maxLevel: skill.maxLevel }
      }
    }
    throw new Error('条件に合う防具スキルが辞書に無い')
  }

  const artiaWeaponName: MasterInfo['artiaWeaponName'] = () => {
    for (const weapon of master.weapons) {
      const name = dictionary.entries[weapon.id]?.name
      if (name?.startsWith('アーティア') === true) return name
    }
    throw new Error('アーティアで始まる武器が辞書に無い')
  }

  const grantPair: MasterInfo['grantPair'] = () => {
    const kindOf = new Map(master.skills.map((s) => [s.id, s.kind]))
    const bonuses = master.setBonuses
    const series = bonuses.filter(
      (b) => kindOf.get(b.skillId) === 'series' && b.thresholds.length === 2,
    )
    const groups = bonuses.filter(
      (b) => kindOf.get(b.skillId) === 'group' && b.thresholds.length === 1,
    )
    const parts = [...new Set(master.armors.map((a) => a.part))]
    for (const s of series) {
      for (const g of groups) {
        const options = parts.map((part) =>
          [
            ...new Set(
              master.armors
                .filter((a) => a.rank === 'high' && a.part === part)
                .map(
                  (a) =>
                    `${a.setBonusIds.includes(s.id) ? 1 : 0},${a.setBonusIds.includes(g.id) ? 1 : 0}`,
                ),
            ),
          ].map((key) => key.split(',').map(Number) as [number, number]),
        )
        const sNeed = s.thresholds[1]?.pieces ?? 0
        const gNeed = g.thresholds[0]?.pieces ?? 0
        // 防具だけでは届かず、武器が両方を1部位ぶん足すと届く組
        if (!reachable(options, [sNeed, gNeed]) && reachable(options, [sNeed - 1, gNeed - 1])) {
          return { seriesName: dictionaryName(s.skillId), groupName: dictionaryName(g.skillId) }
        }
      }
    }
    throw new Error('武器の付与スキルがあって初めて満たせる組がマスターに無い')
  }

  function dictionaryName(id: string): string {
    const entry = dictionary.entries[id]
    if (entry === undefined) throw new Error(`辞書に ${id} の名前が無い`)
    return entry.name
  }

  const headArmorWithSkill: MasterInfo['headArmorWithSkill'] = (skillId) => {
    const level = (a: RawMaster['armors'][number]) =>
      a.skills.find((k) => k.skillId === skillId)?.level ?? 0
    const [best] = master.armors
      .filter((a) => a.part === 'head' && a.rank === 'high' && level(a) > 0)
      .sort((a, b) => level(b) - level(a))
    if (best === undefined) throw new Error(`${skillId} を持つ上位の頭の防具がマスターに無い`)
    return dictionaryName(best.id)
  }

  const weaponNameWithSkill: MasterInfo['weaponNameWithSkill'] = (weaponType, skillId, level) => {
    const weapon = master.weapons.find(
      (w) =>
        w.weaponType === weaponType &&
        w.skills.length === 1 &&
        w.skills.some((s) => s.skillId === skillId && s.level === level),
    )
    if (weapon === undefined) {
      throw new Error(`${weaponType} で ${skillId} Lv${level} だけを持つ武器がマスターに無い`)
    }
    return dictionaryName(weapon.id)
  }

  const weaponTypeEffects: MasterInfo['weaponTypeEffects'] = (skillId, level) => {
    const skill = master.skills.find((s) => s.id === skillId)
    const effects = skill?.effectsByLevel[level - 1]
    if (effects === undefined) throw new Error(`マスターに ${skillId} Lv${level} の効果が無い`)
    return effects.flatMap((e) =>
      e.weaponTypes === undefined ? [] : [{ value: e.value, weaponTypes: e.weaponTypes }],
    )
  }

  const decorationOnlySkill: MasterInfo['decorationOnlySkill'] = () => {
    // 鑑定護石の出現パターン（appraisedCharm）は検索の候補ではない（検索の候補はユーザーが登録した鑑定護石だけ）ので見ない
    const owned = new Set(
      [...master.weapons, ...master.armors, ...master.charms].flatMap((x) =>
        x.skills.map((s) => s.skillId),
      ),
    )
    const weaponNames = master.weapons.map((w) => dictionaryName(w.id))
    for (const skill of master.skills) {
      if (skill.kind !== 'weapon' || owned.has(skill.id)) continue
      const decorations = master.decorations.filter((d) =>
        d.skills.some((s) => s.skillId === skill.id),
      )
      if (decorations.length < 2 || decorations.some((d) => d.target !== 'weapon')) continue
      const need = Math.max(...decorations.map((d) => d.slotLevel))
      const weapon = master.weapons.find((w) => {
        if (w.skills.length > 0 || w.setBonusIds.length > 0) return false
        if (!w.slots.some((s) => s.target === 'weapon' && s.level >= need)) return false
        // 武器の選択は名前の前方一致で行うので、名前が他の武器の名前の先頭に当たらないものに限る
        const name = dictionaryName(w.id)
        return weaponNames.filter((n) => n.startsWith(name)).length === 1
      })
      if (weapon === undefined) continue
      return {
        skillId: skill.id,
        decorationNames: decorations.map((d) => dictionaryName(d.id)),
        weaponName: dictionaryName(weapon.id),
      }
    }
    throw new Error('装飾品からしか得られない武器スキルと、それを付けられる武器がマスターに無い')
  }

  return {
    decorationOnlySkill,
    weaponNameWithSkill,
    weaponTypeEffects,
    headArmorWithSkill,
    kanjiArmorSkill,
    artiaWeaponName,
    grantPair,
    version: master.version,
    nameOf: (id) => {
      const entry = dictionary.entries[id]
      if (entry === undefined) throw new Error(`辞書に ${id} の名前が無い`)
      return entry.name
    },
    maxLevelOf: (skillId) => {
      const skill = master.skills.find((s) => s.id === skillId)
      if (skill === undefined) throw new Error(`マスターに ${skillId} が無い`)
      return skill.maxLevel
    },
    plainWeaponId: plain.id,
    elementWeapon: () => firstWeaponOfElements(ELEMENT_TYPES),
    statusWeapon: () => firstWeaponOfElements(STATUS_TYPES),
    weaponSkillCategoryIds: () => [
      ...new Set(master.skills.filter((s) => s.kind === 'weapon').map((s) => s.category)),
    ],
  }
}
