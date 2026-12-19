/**
 * Проверенные ролики YouTube для упражнений (фасад — VideoFacade.astro).
 * iframe с youtube-nocookie.com подключается только после клика пользователя;
 * до клика никаких запросов к YouTube/Google не происходит.
 *
 * Проверка актуальности и встраиваемости: `npm run check:videos` (oEmbed + embed-страница).
 */
export interface VideoConfig {
  youtubeId: string;
  title: string;
  channel: string;
  url: string;
  /** Дата последней проверки доступности через oEmbed. */
  verifiedAt: string;
}

const CHECKED = '2026-12-19';

function v(youtubeId: string, title: string, channel: string): VideoConfig {
  return { youtubeId, title, channel, url: `https://www.youtube.com/watch?v=${youtubeId}`, verifiedAt: CHECKED };
}

export const VIDEOS: Record<string, VideoConfig> = {
  /* Ноги */
  'barbell-squat': v('7v_V6xiA_AA', 'How to Perform A Back Squat', 'Squat University'),
  'goblet-squat': v('MeIiIdhvXT4', 'How To: Goblet Squat', 'ScottHermanFitness'),
  'leg-press': v('B6rGDcfyPto', 'How To Leg Press For Best Quad Growth | Targeting The Muscle Series', 'Renaissance Periodization'),
  'bulgarian-split-squat': v('hPlKPjohFS0', 'The PERFECT Bulgarian Split Squat (Avoid These Errors!)', 'Squat University'),
  lunges: v('D7KaRcUTQeE', 'How To: Dumbbell Stepping Lunge', 'ScottHermanFitness'),
  'romanian-deadlift': v('_oyxCn2iSjU', 'HOW TO DO ROMANIAN DEADLIFTS (RDLs): Build Beefy Hamstrings With Perfect Technique', 'Jeff Nippard'),
  'dumbbell-rdl': v('FQKfr1YDhEk', 'How To: Dumbbell Romanian Deadlift', 'ScottHermanFitness'),
  'conventional-deadlift': v('XxWcirHIwVo', 'How to PROPERLY Deadlift for Growth (5 Easy Steps)', 'Jeremy Ethier'),
  'lying-leg-curl': v('vl5nUdE9mWM', 'How to Lying Leg Curl | Proper Technique, Set Up, & Mistakes', 'Physique Development'),
  'leg-extension': v('ljO4jkwv8wQ', 'How To Do Leg Extensions With Perfect Technique (Grow Every Quad Head)', 'Jeff Nippard'),
  'standing-calf-raise': v('SVtg-1loH4c', 'How to PROPERLY Standing Calf Raise | Tips & Common Mistakes', 'Colossus Fitness'),
  'glute-bridge': v('OUgsJ8-Vi0E', 'How to Perform the Perfect Glute Bridge', 'Airrosti Rehab Centers'),

  /* Грудь */
  'bench-press': v('rT7DgCr-3pg', 'How To: Barbell Bench Press', 'ScottHermanFitness'),
  'incline-dumbbell-press': v('8iPEnn-ltC8', 'How To: Dumbbell Incline Chest Press', 'ScottHermanFitness'),
  'push-ups': v('IODxDxX7oi4', 'The Perfect Push Up | Do it right!', 'Calisthenicmovement'),
  'dumbbell-fly': v('eozdVDA78K0', 'How To: Dumbbell Flys On A Flat Bench', 'ScottHermanFitness'),
  'cable-crossover': v('taI4XduLpTk', 'How to Do Cable Crossovers', 'LIVESTRONG'),
  dips: v('2z8JmcrW-As', 'The Perfect Dip - Do it right', 'Calisthenicmovement'),

  /* Спина */
  'bent-over-row': v('9efgcAjQe7E', 'How To: Barbell Bent-Over Row', 'ScottHermanFitness'),
  'one-arm-dumbbell-row': v('roCP6wCXPqo', "How to Perfect Your Dumbbell Row | Form Check | Men's Health", "Men's Health"),
  'pull-ups': v('eGo4IYlbE5g', 'The Perfect Pull Up - Do it right!', 'Calisthenicmovement'),
  'lat-pulldown': v('CAwf7n6Luuc', 'How To: Lat Pulldown | 3 GOLDEN RULES', 'ScottHermanFitness'),
  'seated-cable-row': v('GZbfZ033f74', 'How To: Seated Low Row (LF Cable)', 'ScottHermanFitness'),
  'face-pull': v('ljgqer1ZpXg', 'STOP F*cking Up Face Pulls (PROPER FORM!)', 'ATHLEAN-X'),
  shrugs: v('cJRVVxmytaM', 'How To: Dumbbell Shrugs', 'ScottHermanFitness'),

  /* Плечи */
  'overhead-press': v('2yjwXTZQDDI', 'How To: Standing Straight-Bar Military / Overhead Press', 'ScottHermanFitness'),
  'seated-dumbbell-press': v('qEwKCR5JCog', 'How To: Dumbbell Shoulder Press', 'ScottHermanFitness'),
  'lateral-raise': v('PzsMitRdI_8', 'How to do the DUMBBELL LATERAL RAISE! | 2 Minute Tutorial', 'Max Euceda'),
  'rear-delt-fly': v('ttvfGg9d76c', 'How To: Dumbbell Bent-Over Raise', 'ScottHermanFitness'),
  'pike-push-up': v('RuGjXUHRYSI', 'Pike Push Up | The RIGHT way', 'Andrew Alinda'),

  /* Руки */
  'barbell-curl': v('LY1V6UbRHFM', 'How To: Straight-Bar Bicep Curl', 'ScottHermanFitness'),
  'hammer-curl': v('zC3nLlEvin4', 'How To: Dumbbell Hammer Curl', 'ScottHermanFitness'),
  'french-press': v('d_KZxkY_0cM', 'How To: Skull Crushers', 'ScottHermanFitness'),
  'cable-triceps-pushdown': v('_w-HpW70nSQ', 'HOW TO: Cable Triceps Pushdown || 3 Golden Rules (FOR GROWTH)', 'ScottHermanFitness'),
  'overhead-dumbbell-triceps-extension': v('-Vyt2QdsR7E', 'How To: Standing Overhead Dumbbell Tricep Extension', 'ScottHermanFitness'),

  /* Кор */
  plank: v('kL_NJAkCQBg', 'Mastering the Plank - In Just 2 Minutes', 'Calisthenicmovement'),
  crunch: v('NGRKFMKhF8s', 'How To: Floor Crunch', 'ScottHermanFitness'),
  'hanging-leg-raise': v('Pr1ieGZ5atk', 'Hanging Leg Raise | HOW-TO', 'ATHLEAN-X'),
  'russian-twist': v('fCHFQTBqm-U', 'How to PROPERLY Do Russian Twists For ABS (FIX THIS NOW!)', 'Colossus Fitness'),
  'side-plank': v('rCxF2nG9vQ0', 'How to do the perfect Side Plank and most common mistakes', 'Get Exercise Confident'),
};
