import { accentCycle } from '@/theme/palette';

export interface SeedArchetype {
  id: string;
  name: string;
  description: string;
  keywords: string[];
}

export interface SeedArchetypeSet {
  id: string;
  name: string;
  source: string;
  archetypes: SeedArchetype[];
}

const a = (id: string, name: string, description: string, keywords: string[]): SeedArchetype => ({
  id,
  name,
  description,
  keywords,
});

export const seedArchetypeSets: SeedArchetypeSet[] = [
  {
    id: 'set-jungian',
    name: 'Jungian 12',
    source:
      "Carl Jung's archetypes as popularized by Carol S. Pearson and Margaret Mark, The Hero and the Outlaw (2001)",
    archetypes: [
      a('jung-innocent', 'Innocent', 'Trusts that the world is good and seeks happiness through simplicity and doing the right thing. Their faith can be a light for others or a blindness that gets them hurt.', ['optimism', 'purity', 'trust', 'faith']),
      a('jung-everyman', 'Orphan / Everyman', 'Wants to belong and connect on equal footing, valuing common sense and solid virtues. Fears standing out or being left behind.', ['belonging', 'realism', 'empathy', 'ordinary']),
      a('jung-hero', 'Hero', 'Proves their worth through courage and mastery, rising to meet the great challenge. Risks arrogance and always needing another battle.', ['courage', 'mastery', 'discipline', 'victory']),
      a('jung-caregiver', 'Caregiver', 'Protects and provides for others, often at real cost to themselves. Their generosity can curdle into martyrdom or smothering.', ['nurture', 'sacrifice', 'protection', 'compassion']),
      a('jung-explorer', 'Explorer', 'Chases freedom and authenticity by venturing into the unknown rather than settling. Restlessness can leave them rootless and alone.', ['freedom', 'wanderlust', 'discovery', 'independence']),
      a('jung-rebel', 'Rebel', 'Breaks what deserves breaking — rules, conventions, regimes. Liberation is their gift; destruction for its own sake is their shadow.', ['defiance', 'revolution', 'disruption', 'outlaw']),
      a('jung-lover', 'Lover', 'Seeks intimacy, beauty, and devotion, committing fully to people and passions. Fears being unwanted more than anything.', ['passion', 'intimacy', 'devotion', 'beauty']),
      a('jung-creator', 'Creator', 'Driven to give form to a vision, making something enduring where nothing was. Perfectionism can stall them forever short of done.', ['imagination', 'artistry', 'vision', 'perfectionism']),
      a('jung-jester', 'Jester', 'Lives for the moment and uses humor to tell truths no one else can say aloud. May clown to avoid ever being taken seriously.', ['humor', 'play', 'irreverence', 'truth-telling']),
      a('jung-sage', 'Sage', 'Pursues truth through knowledge, analysis, and reflection, advising rather than acting. Can study a problem forever and never commit.', ['wisdom', 'knowledge', 'analysis', 'detachment']),
      a('jung-magician', 'Magician', 'Transforms situations and people by understanding the hidden laws that govern them. Power to change reality can slide into manipulation.', ['transformation', 'power', 'alchemy', 'charisma']),
      a('jung-ruler', 'Ruler', 'Takes responsibility for order and prosperity, leading from authority. Control is both their strength and their trap.', ['control', 'order', 'leadership', 'authority']),
    ],
  },
  {
    id: 'set-propp',
    name: "Propp's Dramatis Personae",
    source: 'Vladimir Propp, Morphology of the Folktale (1928)',
    archetypes: [
      a('propp-hero', 'Hero', 'The seeker who departs on the quest, reacts to the donor, and ultimately resolves the lack the tale opens with.', ['quest', 'seeker', 'protagonist', 'departure']),
      a('propp-villain', 'Villain', 'Creates the harm or lack that sets the tale in motion and struggles against the hero directly.', ['antagonist', 'harm', 'struggle', 'menace']),
      a('propp-donor', 'Donor', 'Tests the hero — often in disguise — and provides the magical agent once the hero proves worthy.', ['test', 'gift', 'magical agent', 'gatekeeper']),
      a('propp-helper', 'Helper', 'Accompanies and aids the hero: transporting them, solving hard tasks, rescuing them at the brink.', ['aid', 'companion', 'rescue', 'loyalty']),
      a('propp-princess', 'Princess / Prize', 'The sought-for person (and their father), who sets difficult tasks, exposes the false hero, and marries the true one.', ['sought-for', 'reward', 'recognition', 'tasks']),
      a('propp-dispatcher', 'Dispatcher', 'Makes the lack known and sends the hero on their way.', ['send-off', 'mission', 'catalyst', 'summons']),
      a('propp-false-hero', 'False Hero', 'Claims credit for the hero’s deeds and presses unfounded claims until exposed.', ['impostor', 'usurper', 'claims', 'exposure']),
    ],
  },
  {
    id: 'set-journey',
    name: "Hero's Journey Roles",
    source: "Christopher Vogler, The Writer's Journey (1992), after Joseph Campbell",
    archetypes: [
      a('journey-hero', 'Hero', 'The audience’s window into the story, who leaves the ordinary world, endures the ordeal, and returns changed.', ['protagonist', 'sacrifice', 'growth', 'ordeal']),
      a('journey-mentor', 'Mentor', 'Gives the hero training, gifts, or confidence to cross into the adventure — the voice of hard-won experience.', ['guide', 'teacher', 'gift', 'wisdom']),
      a('journey-threshold-guardian', 'Threshold Guardian', 'Blocks the way at gateways, testing whether the hero is committed enough to pass.', ['obstacle', 'test', 'gatekeeper', 'resolve']),
      a('journey-herald', 'Herald', 'Announces the call to adventure and the coming of significant change.', ['call', 'change', 'messenger', 'catalyst']),
      a('journey-shapeshifter', 'Shapeshifter', 'Shifts in loyalty and appearance, keeping the hero — and the audience — guessing about their true intent.', ['ambiguity', 'loyalty', 'disguise', 'doubt']),
      a('journey-shadow', 'Shadow', 'Embodies the dark side: the villain, the repressed, or the hero’s own destructive potential.', ['darkness', 'villain', 'repressed', 'mirror']),
      a('journey-trickster', 'Trickster', 'Punctures egos and stirs healthy change through mischief and comic relief.', ['mischief', 'comic relief', 'chaos', 'catalyst']),
      a('journey-ally', 'Ally', 'Travels with the hero, offering companionship, skills, and a sounding board.', ['companion', 'support', 'skills', 'loyalty']),
    ],
  },
  {
    id: 'set-masks',
    name: 'Greek Dramatic Masks',
    source: 'Greek comic types from the Tractatus Coislinianus, via Northrop Frye, Anatomy of Criticism (1957)',
    archetypes: [
      a('masks-alazon', 'Alazon', 'The impostor or boaster who claims to be more than he is, and whose pretension blocks the happy resolution.', ['boaster', 'impostor', 'pretension', 'blocking figure']),
      a('masks-eiron', 'Eiron', 'The self-deprecator whose understatement and wit undo the alazon; often the clever underdog who brings the resolution.', ['irony', 'understatement', 'wit', 'underdog']),
      a('masks-bomolochos', 'Bomolochos', 'The buffoon whose jokes and antics exist to amplify the comic mood rather than advance the plot.', ['buffoon', 'clown', 'banter', 'festivity']),
      a('masks-agroikos', 'Agroikos', 'The churl or rustic straight man: rigid, humorless, easily gulled — a foil for everyone else’s comedy.', ['churl', 'rustic', 'straight man', 'rigidity']),
    ],
  },
];

/** Deterministic color for the i-th archetype within a set. */
export function seedColor(index: number): string {
  return accentCycle[index % accentCycle.length] ?? accentCycle[0];
}
