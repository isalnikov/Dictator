// EN: translations of events group secret-a1 (Lenin, Stalin — first half of the secret cast).
export default {
  ev_sec_lenin_nepp: {
    title: 'The Revolution Won — Now What About the Economy?',
    text: 'Grain-requisitioning squads carried the revolution all the way to victory, and the country is still hungry. The Leader asks himself a rhetorical question and immediately starts hunting for an answer: the markets are silent, the peasants are waiting, and the Party is already drafting a resolution — in case somebody eats before the idea does.',
    options: [
      {
        label: 'Replace requisitioning with a fixed tax',
        hint: 'The peasants breathe easy; the radicals, with great effort',
        result: 'The tax came in to replace the seizures. The peasants started growing surpluses “for themselves,” and the Party decided not to notice: the main thing was that the grain was in the barns, not in somebody’s fists.',
      },
      {
        label: 'Declare requisitioning the cornerstone of victory',
        hint: 'Loud, but the barns stay silent',
        result: 'The Supreme Soviet declared the seizures “a new world system.” The world did not confirm, but the report was already printed in a million copies.',
      },
      {
        label: 'Let the market work — under Party supervision',
        hint: 'Clever, but bureaucratic',
        result: 'A Committee for Coordinating the Plan and the Market was established. It sits longer than the markets themselves, but at least the reports look beautiful.',
        delayed: ['The market did everything on its own, and the Party had to explain to the voters why prices were higher than the promises.'],
      },
    ],
  },
  ev_sec_lenin_prodrazvyorstka: {
    title: 'Requisitioning: We Seize the Surplus, the Barns Stay Empty',
    text: 'The requisition squads came back from the villages with rumors instead of grain: the peasants hide their surpluses better than state secrets. The procurement offices propose requisitioning the rumors themselves — as material subject to confiscation.',
    options: [
      {
        label: 'Send agitators instead of squads',
        hint: 'Words are cheaper than rye',
        result: 'The agitators worked for three days. The peasants handed over their grain and, in exchange, received a membership card and a portrait of the Leader.',
        delayed: ['The agitators persuaded the peasants to surrender their surpluses voluntarily. A spectacular report; the barns are half full.'],
      },
      {
        label: 'File an official report on every barn',
        hint: 'A bureaucratic approach to hunger',
        result: 'The reports were drawn up flawlessly. No grain was found, but the paperwork is now a textbook for every requisition squad in the country.',
      },
      {
        label: 'Declare the surpluses a “voluntary delivery to the proletariat”',
        hint: 'Everything by arrangement',
        result: 'The press marveled at how voluntary the deliveries were. The peasants, however, kept hiding their surpluses just as diligently as before.',
      },
    ],
  },
  ev_sec_lenin_goelelro: {
    title: 'GOELRO: Electrifying the Country and the Whole Party',
    text: 'The national electrification plan has been approved. The problem is that there is no electricity, there are no power stations, and in some districts people have seen electricity only in a railway timetable. The Leader is convinced: if the plan is bold enough, the current will appear on its own.',
    options: [
      {
        label: 'Build power stations at full capacity',
        hint: 'Expensive, but built to last for centuries',
        result: 'Construction started in twelve districts at once. The estimates grew faster than the poles, but the Leader forbade anyone from calling it panic.',
        delayed: ['The first turbines roared to life. Districts that had never seen electric light began holding evening parties by lamplight — and winning those, too.'],
      },
      {
        label: 'Electrify the capital first, the rest later',
        hint: 'Gradualism is the courtesy of revolutions',
        result: 'The capital blazed with a thousand lights. The provinces demanded the same; the ministry promised “by the next revolutionary anniversary.”',
      },
      {
        label: 'Order the lamps abroad, under a concession',
        hint: 'Cheap, but not our own',
        result: 'The lamps arrived from abroad with instructions in a foreign language. The districts translated every instruction, but the light showed up anyway.',
        delayed: ['The foreign supplier added a separate line item: “illumination of the consciousness.” The bill was paid, but with feelings.'],
      },
    ],
  },
  ev_sec_lenin_world_fire: {
    title: 'The World Fire Is Smoldering in the West',
    text: 'Intelligence reports: the revolution in the neighboring countries has been “any day now” for the third year running. The Leader suggests not waiting but lighting it — with agit-trains, leaflets, and sincere enthusiasm. The ministers warn of the consequences, but the enthusiasm drowns out the warnings.',
    options: [
      {
        label: 'Send the agit-trains to the border',
        hint: 'Fire spreads faster than rumors',
        result: 'The trains are dispatched; the leaflets outrun the carriages. The foreign press is already writing about “the red threat,” the ministry about “the enthusiastic avant-garde.”',
        delayed: ['The neighbors welcomed the fire warmly, but also took measures: they reinforced the borders and sent the trains back with interest.'],
      },
      {
        label: 'Proclaim a Day of International Solidarity',
        hint: 'A holiday instead of a revolution',
        result: 'The holiday was held in grand style: speeches, marches, concerts. The revolution, as usual, did not happen, but the mood was at an all-time high.',
      },
      {
        label: 'Wait until they overthrow things themselves',
        hint: 'Strategic patience',
        result: 'The Leader announced a strategy of wait-and-see. The ministers were disappointed, but the diary confirmed the correctness of the line.',
        delayed: ['Patience was rewarded: the neighbors really did overthrow something on their own. The Leader wrote a single word in his diary: “confirmed.”'],
      },
    ],
  },
  ev_sec_lenin_subbotnik: {
    title: 'Clean-Up Saturday: the People Turned Out to Work Voluntarily',
    text: 'The government proclaimed a subbotnik — voluntary, unpaid labor for the good of the cause. The people took the proclamation literally: they showed up for the clean-up instead of lining up for rations. Idleness turned out to be stronger than any decree: loafing in such a crowd would have been awkward.',
    options: [
      {
        label: 'Organize a city-wide clean-up day',
        hint: 'Enthusiasm is free; brooms are not',
        result: 'The capital was cleaned in a single day. The citizens got so inspired that they demanded another one — already on Monday.',
        delayed: ['The enthusiasm ran dry: the third clean-up day passed without a single volunteer. The ministry had to send reminders by telegram.'],
      },
      {
        label: 'Turn the clean-up day into a competition with prizes',
        hint: 'Socialist competition at its very finest',
        result: 'The best clean-up crew received a portrait of the Leader and a coupon for bread without standing in line. The competition reached unprecedented heights.',
      },
      {
        label: 'Proclaim Sunday a continuation of the clean-up day',
        hint: 'Two for the price of one',
        result: 'The decree on the double clean-up day was received with rapture. The rapture belonged to the officials: now there would be even more paperwork.',
      },
    ],
  },
  ev_sec_lenin_concessions: {
    title: 'Concessions: Foreigners Will Build, We Will Supervise',
    text: 'The government proposed handing part of the factories to foreign concessionaires: they will put up the money, they will build, and we shall “exercise supervision.” The oligarchs are alarmed, the economists intrigued, and the Leader sees in concessions a way to “learn from the bourgeoisie.”',
    options: [
      {
        label: 'Hand out concessions left and right',
        hint: 'They will build; we will take a cut',
        result: 'The factories were handed to the foreigners under supervision. The supervision turned out to be permanent, and the foreigners persistent.',
        delayed: ['The concessionaires fulfilled the plan ahead of schedule. The ministry noted: “the experience will come in handy.”'],
      },
      {
        label: 'Concessions for the railway dining cars only',
        hint: 'A test balloon for the system',
        result: 'The dining cars on the branch lines were leased to foreigners. The borscht there became legendary — and so did the queues.',
      },
      {
        label: 'Refuse the concessions and electrify ourselves',
        hint: 'Pride does not measure in percent',
        result: 'The concessions were returned unclaimed. The Leader declared a course toward self-sufficiency, with the power station as the symbol of the age.',
      },
    ],
  },
  ev_sec_lenin_propaganda: {
    title: 'The Newspaper: Agitator and Collective Organizer',
    text: 'The Party passed a landmark resolution: the newspaper becomes the chief organizer of the masses. The print shops are overloaded, the journalists are inspired, and the readers, having read about the impending World Fire, decided to wait and see — just in case.',
    options: [
      {
        label: 'Print red newspapers instead of flour',
        hint: 'Ideology is more filling',
        result: 'The newspapers went out by the ton. The population reads with interest about building communism, but still loves rye bread more.',
      },
      {
        label: 'Set up reading rooms for the unlettered',
        hint: 'Enlightenment to the people',
        result: 'Reading rooms opened on every corner. They read the whole issue aloud; the unlettered read half of it — but with soul.',
        delayed: ['The reading rooms started retelling the newspapers to one another. The Party noted: oral agitation is still agitation.'],
      },
      {
        label: 'Require the workers to read the newspapers aloud',
        hint: 'Oral agitation around the clock',
        result: 'At the factories the newspapers are now read aloud in shifts. The night shift is finally in the loop, and the literate are in a mild shock.',
      },
    ],
  },
  ev_sec_lenin_counterrevolution: {
    title: 'Fighting the Counterrevolution — Mostly Rumors',
    text: 'The Special Department reported a wave of counterrevolutionary rumors: apparently the new bread had turned tastier, and the Leader had turned softer. The government is alarmed: taste is a dangerous kind of counterrevolution. A special commission on fighting rumors has been created.',
    options: [
      {
        label: 'Create a Rumor Control Department',
        hint: 'Bureaucracy against the myths',
        result: 'The department got to work: every rumor is now registered, indexed, and rebutted under a special procedure.',
        delayed: ['The department fought rumors for four months and issued a report stating that all rumors, except one, were false.'],
      },
      {
        label: 'Answer the rumors with a cheerful newspaper',
        hint: 'Smile the counterrevolution away',
        result: 'The newspaper printed smiley faces and a recipe for tasty bread. Faced with optimism, the rumors lost some of their punch.',
      },
      {
        label: 'Arrest the ringleader of the rumors',
        hint: 'A made example, but nerve-racking',
        result: 'A conveniently imaginary ringleader was arrested, symbolically. The commission is pleased, the press is outraged, and the rumors have moved to another district.',
      },
    ],
  },

  ev_sec_stalin_industrialization: {
    title: 'We Are 50–100 Years Behind — We Shall Catch Up!',
    text: 'The Leader has declared: we are 50 to 100 years behind the advanced countries, and this gap must be closed within a single decade. The ministers looked at the Treasury, and the Treasury looked at the ministers. The plan was adopted unanimously — the only such unanimity of those years.',
    options: [
      {
        label: 'Put everything into new factories',
        hint: 'Concrete and steel instead of savings',
        result: 'The construction of two hundred factories started all at once. The estimates were revised daily, but the Leader ordered it to be counted as enthusiasm.',
        delayed: ['The factories are running. The country got steel, the ministers got decorations, and the Treasury got a long rest.'],
      },
      {
        label: 'Build together with foreign specialists',
        hint: 'We will rent the experience and pay in gold',
        result: 'The foreign engineers arrived with blueprints and demands. The country got factories, and the ministries got new departments of “translation control.”',
      },
      {
        label: 'Report on the construction through the press',
        hint: 'The plan is fulfilled on paper',
        result: 'The factories were “commissioned” via the newspapers and the radio. The population is inspired, the economy is confused, and the ministry is pleased.',
        delayed: ['The press praised the construction, but visitors could not find the factories: the reports ran a whole year ahead of reality.'],
      },
    ],
  },
  ev_sec_stalin_collectivization: {
    title: 'Collectivization: the Farm Is Shared, the Cow Is Private',
    text: 'The government decided to merge all the peasants into collective farms — and the peasants to merge their own opinions on the matter. In the end the plan was adopted, and the cows remained a disputed question: officially shared, in practice every cow had its own somebody.',
    options: [
      {
        label: 'Merge the collective farms in a single night',
        hint: 'Speed is a virtue; the cows disagree',
        result: 'The collective farms were created faster than there were chairs in the meeting hall. The Leader declared the difficult but happy period of unification closed.',
        delayed: ['The collective farms were created, but the accounting was thrown off: the collective counted the cows, and every cow counted herself.'],
      },
      {
        label: 'Launch the “Shock Farmer of the Collective” campaign',
        hint: 'Shock-pace through sheer inspiration',
        result: 'The shock farmers of collective labor were placed on the front pages. The others demanded the same, and the ministry introduced a third category — “almost shock.”',
      },
      {
        label: 'Keep the private plot, but report it as collective',
        hint: 'Mystical statistics',
        result: 'The reports showed complete collectivization; the household plots showed the opposite. The ministry suggested not showing the household plots.',
        delayed: ['The private plots flourished so much that the collective-farm reports had to be rewritten: the farm was losing to the side plot head for head of livestock.'],
      },
    ],
  },
  ev_sec_stalin_five_year_4: {
    title: 'The Five-Year Plan in Four Years',
    text: 'The Leader proposed completing the Five-Year Plan in four years, and the ministers — over-fulfilling the paperwork in two. The plan was approved with honors and a bonus. The fifth year was excluded from the calculations “as a reserve of glory.”',
    options: [
      {
        label: 'Declare the plan over-fulfilled',
        hint: 'A plan is a plan; statistics is a special format',
        result: 'The plan was declared fulfilled in three and a half years. The remaining six months were declared “a technical over-fulfillment.”',
        delayed: ['The over-fulfilled plan collided with reality: the factories produced, the warehouses did not accept. The statistics carried on celebrating.'],
      },
      {
        label: 'Fulfill the plan early — but honestly',
        hint: 'A rarity, almost pathological',
        result: 'The plan really was fulfilled early. The ministers did not believe it, the opposition did not believe it, and the Leader ordered nobody to write about it — “modesty.”',
      },
      {
        label: 'Postpone the feat to a more convenient year',
        hint: 'A strategic pause',
        result: 'The feat was postponed “to a more convenient year.” The year never turned up, but stability grew — the ministry is pleased.',
      },
    ],
  },
  ev_sec_stalin_magnitka: {
    title: 'Magnitka and Dneprostroi: Steel and the Dnieper',
    text: 'Two colossal projects were announced at once: a metallurgical giant in a field and a dam on a river. The engineers suggested building them one after the other; the Leader said both at once — “so the river does not outrun the field.” The Treasury listened and began to age.',
    options: [
      {
        label: 'Build Magnitka at full capacity',
        hint: 'Steel is the head of everything',
        result: 'Magnitka was built where, before, there had been nothing but wind. The wind now complains of a draft.',
        delayed: ['The blast furnaces are lit. The country got steel, and the rivals got new occasions for friendly competition.'],
      },
      {
        label: 'Focus on the Dnieper hydroelectric station',
        hint: 'Electricity for the whole country',
        result: 'The dam was built, the river was tamed, and the turbines hum the Internationale. The ministers dance to the electricity themselves.',
      },
      {
        label: 'Buy the blast furnaces abroad and “assemble” them at home',
        hint: 'Import substitution, express edition',
        result: 'The furnaces were bought, delivered, and assembled. The assembly manual was written after the assembly, but the little details were not dwelled upon.',
        delayed: ['The “assembly” turned out to be a resale: the furnaces arrived in parts and were sold for a third time as “surplus.” The auditors found the invoices.'],
      },
    ],
  },
  ev_sec_stalin_stakhanovtsy: {
    title: 'The Stakhanovite Movement: One Man Fulfilled the Quota for Everyone',
    text: 'A coal miner fulfilled a month’s quota in a single shift, and the government saw in it a call to action. The Stakhanovite movement began: shock labor, socialist competition, and quotas impossible to fulfill without a miracle. Or without a second shift.',
    options: [
      {
        label: 'Shower the Stakhanovites with medals and bonuses',
        hint: 'A hero of labor deserves the best',
        result: 'The Stakhanovites were buried under medals. The others got inspired and began fulfilling the plan out of the corner of their eye.',
        delayed: ['The Stakhanovites got used to the bonuses and started fulfilling the quota with interest — for the sake of the bonuses. Nobody noticed the quota; everybody noticed the bonuses.'],
      },
      {
        label: 'Recalculate the quotas by real contribution',
        hint: 'A dreadful innovation',
        result: 'The quotas were lowered to achievable levels. The miners are content, the planners are dismayed: how is one supposed to motivate people with logic?',
      },
      {
        label: 'Secretly raise the quotas “in reserve”',
        hint: 'A reserve for the Five-Year Plan',
        result: 'The quotas were doubled “in reserve.” The “reserve” ran out in the very first shift.',
        delayed: ['The reserve quotas leaked out to the factories: the workers realized that “in reserve” meant for real. The discontent grew, but it was celebrated as enthusiasm.'],
      },
    ],
  },
  ev_sec_stalin_cult: {
    title: 'The Cult of Personality: a Portrait Everywhere, Even in the Refrigerator',
    text: 'The ministry proposed immortalizing the Leader in bronze, in marble, and in verse. The idea traveled so far that portraits appeared in schools, institutes, and refrigerators. The critics warned of excesses, but the excesses were approved by majority vote.',
    options: [
      {
        label: 'Commission monumental busts for every district',
        hint: 'Bronze is more reliable than marble',
        result: 'A bust was installed in every district. Now every citizen can gaze upon the Leader at any time of day — convenient for all.',
        delayed: ['The busts inspired the people so much that they began greeting them. The ministry noted a rise in personal culture.'],
      },
      {
        label: 'Replace the portraits with mirrors: “behold the Leader in yourself”',
        hint: 'Saving on bronze',
        result: 'The institutions installed mirrors with engraved borders. The people saw both the Leader and themselves, were a little puzzled — but appreciated it.',
      },
      {
        label: 'Proclaim modesty a virtue as well',
        hint: 'The pendulum swings the other way',
        result: 'The ministry ordered the number of portraits reduced. The order was carried out with diligence: there are fewer portraits now, but each one is even bigger.',
      },
    ],
  },
  ev_sec_stalin_discipline: {
    title: 'Criticism and Self-Criticism: the Wheel of Truth',
    text: 'The Party launched criticism and self-criticism in grand style. The officials were thrilled: now they could officially criticize one another while criticizing nobody at all. Only the critics were disappointed: the criticism turned out to be mandatory.',
    options: [
      {
        label: 'Set up regular cycles of self-criticism',
        hint: 'Truth is stewed in the collective',
        result: 'Self-criticism became a tradition. The meeting minutes are thicker than the meetings themselves, but the truth is in short supply.',
        delayed: ['The cycles became routine: the officials criticize each other faster than problems appear. The Ministry of Order is pleased.'],
      },
      {
        label: 'Promote the loudest critics',
        hint: 'The stick instead of the carrot',
        result: 'The best critics were promoted to ministers. The criticism grew even sharper, but now it came with a salary and an office.',
        delayed: ['The promoted critics began criticizing their former colleagues. The colleagues did not forgive, and the ministry had to create a Commission for Reconciling with Criticism.'],
      },
      {
        label: 'Accept the criticism — but into the archive',
        hint: 'A dignified silence',
        result: 'All the criticism was registered, thanked, and sealed in the archive. The archive, however, now has a critical mass of its own.',
      },
    ],
  },
  ev_sec_stalin_plan_100: {
    title: 'The Plan Is 100% Fulfilled — So Why Are the Warehouses Empty?',
    text: 'The report praised the over-fulfillment of the plan, but the warehouses were empty: the goods had been fulfilled on paper, not in kind. The minister explained: “A plan is a plan, and a warehouse is a warehouse.” The Leader asked to reconcile the irreconcilable.',
    options: [
      {
        label: 'Find out where the plan went',
        hint: 'Unpleasant, but necessary',
        result: 'The commission found the missing plan in the ministry’s basement. It had been lying there under a pile of memos, doing nothing.',
        delayed: ['The investigation showed: the plan had been produced, but the accounting office had bureaucratically “lost” it. A new accounting form saved the situation.'],
      },
      {
        label: 'Declare the empty warehouses “full in reserve”',
        hint: 'Metaphorical accounting',
        result: 'The government announced: the warehouses are empty because they are full of strategic reserves, in case of an enemy. The enemy, however, did not confirm this.',
        delayed: ['“Reserve fullness” entered the legend: foreign buyers believed it and paid in advance. The deliveries, however, never came.'],
      },
      {
        label: 'Paint the warehouses green — “visual fullness”',
        hint: 'The plan, in colors',
        result: 'The warehouses were painted green, and the photo reports began to look convincing. The painters were decorated; the emptiness was left exactly as it was.',
      },
    ],
  },
};
