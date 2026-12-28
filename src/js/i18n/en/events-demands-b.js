// EN: translations of events group demands-b (people / media / foreign demands).
export default {
  dm_people_kindergarten: {
    title: 'Grandmas Demand Preschool Spots',
    text: 'Grandmas have been queueing for a kindergarten spot since 2014 — the line is now a proper institution with its own charter. “We can put up with anything,” they say, “as long as the grandkids stop raiding the neighbor’s apple tree.”',
    options: [
      {
        label: 'Build kindergartens on an assembly line',
        hint: 'Costly, but the lines shrink',
        result: 'Kindergartens built. The wait is down to a respectable two years — practically Europe already.',
      },
      {
        label: 'Refuse: “the dacha gardens will manage”',
        hint: 'Cheap and unpopular',
        result: 'The ministry sent out gardening guidelines. The grandmas took them literally, and a contest with the state for apples began.',
        delayed: ['Grandmas organized courtyard kindergartens: no curriculum, no regulations, but a scheduled nap time.'],
      },
      {
        label: 'Issue vouchers for private kindergartens',
        hint: 'Let the market sort it out',
        result: 'Vouchers handed out. Private kindergartens opened within a week — most of them in former warehouses of premium home appliances.',
        delayed: ['The voucher price rose faster than the number of kindergartens. Grandma’s savings covered the rest.'],
      },
    ],
  },
  dm_people_bread: {
    title: 'The People Demand Bread Prices Be Reversed',
    text: 'Queues outside, flour dust on the shelves. “Bread is not a product, it is a sacrament,” shoppers declare, demanding the price be fixed in stone. The bakers, meanwhile, wash their hands and stare at the floor.',
    options: [
      {
        label: 'Freeze bread prices',
        hint: 'Popular, but the shelves are empty',
        result: 'Prices frozen. Bread vanished from the shelves, but the disappearance was explained as “patriotic enthusiasm.”',
        delayed: ['Bakeries went underground: fixed prices ate the supply. The people eat pasta on holidays.'],
      },
      {
        label: 'Let prices float',
        hint: 'The market will decide',
        result: 'Prices rose, bread appeared. Economists are smiling; shoppers, considerably less often.',
      },
      {
        label: 'Subsidize the bakeries',
        hint: 'A quiet ambush for the budget',
        result: 'Bread got cheaper, and the bakeries became effectively state-funded: every roll is now watched by auditors.',
      },
    ],
  },
  dm_people_salaries: {
    title: 'Doctors and Teachers Ask to Be Paid',
    text: 'Doctors and teachers marched with signs reading “We cannot heal and teach for free.” They demand the three-month back pay be cleared. The unions promise a “constructive” picket — which is to say, tents and a stove.',
    options: [
      {
        label: 'Clear the wage arrears',
        hint: 'Costly, but the people work',
        result: 'The debt cleared. Doctors heal, teachers teach, and the budget pretends not to have noticed.',
      },
      {
        label: 'Refuse: “it will blow over”',
        hint: 'It will not',
        result: 'The debt did not blow over; it formalized itself into a union committee on ethics.',
        delayed: ['Healthcare strike: hospitals switched to appointment-only care — for everyone except the tardy.'],
      },
      {
        label: 'Pay half now, the rest in bonds',
        hint: 'A classic federal scheme',
        result: 'Half paid at once, the rest in Treasury obligations. “Bonds” are now printed on wallpaper.',
        delayed: ['The second half landed on New Year. A double payout — a double blow to the treasury.'],
      },
    ],
  },
  dm_people_newyear: {
    title: 'The People Want Tangerines Before New Year',
    text: '“Father Frost, we want tangerines!” — the voters demand. Activists point out there are still months until New Year, and the promises outnumber the months left. They ask for a free holiday program: tangerines and a little miracle.',
    options: [
      {
        label: 'Hand out tangerines to everyone',
        hint: 'Sweet and ruinous',
        result: 'The country eats tangerines. Father Frosts stand guard at every house; the line at the pharmacy for vitamin C is a record.',
        delayed: ['The tangerine euphoria faded. People began comparing this year’s tangerine program with last year’s — and not to this year’s advantage.'],
      },
      {
        label: 'Refuse: “the miracle is within each of us”',
        hint: 'Philosophical and unpopular',
        result: 'You declared that the miracle lives inside every citizen. The internet laughs; so do the tangerines.',
      },
      {
        label: 'Tangerines for pensioners only',
        hint: 'Targeted generosity',
        result: 'Pensioners got tangerines pressed into their hands personally; everyone else got a greeting on television.',
      },
    ],
  },
  dm_people_fares: {
    title: 'The People vs. Fare Hikes',
    text: 'The mayor of the capital announced a transit fare increase: “This is necessary to renew the rolling stock.” He says this while standing on a bus that has not moved in three days. The people have already made the memes.',
    options: [
      {
        label: 'Cancel the increase',
        hint: 'The people are glad, the buses are not',
        result: 'The hike cancelled. The fleet bought ten new buses — at a “friendly” price from the mayor’s supplier.',
      },
      {
        label: 'Raise the fares',
        hint: 'The treasury is glad, the people are not',
        result: 'Fares up. Buses now run more often — just often enough to make you late for work.',
        delayed: ['Protests against “fare banditry” — that is what the city group chats call it.'],
      },
      {
        label: 'Keep the fares, add exemptions',
        hint: 'A bureaucratic compromise',
        result: 'Exemptions introduced. The line for exemption certificates is now longer than the line for a bus.',
      },
    ],
  },
  dm_people_hospital: {
    title: 'Patients Demand the Hospital Be Fixed',
    text: 'The district hospital in the provinces was closed “for major renovation,” which began in 2019. Patients wrote the president 4,000 letters. Nearly all of them with the same request.',
    options: [
      {
        label: 'Rebuild the hospital',
        hint: 'Costly, but humane',
        result: 'The hospital is finished. The patients are happy, the doctors too: rural hardship rates were raised.',
      },
      {
        label: 'Refuse: “we will fix it later”',
        hint: '“Later” is an eternal concept',
        result: '“Later” is an eternal concept, and the completion certificate was signed before the work even began.',
        delayed: ['Scandal: “Why is there money for a new roof on the presidential residence, but none for the hospital?”'],
      },
      {
        label: 'Send out mobile doctors',
        hint: 'Cheaper than construction',
        result: 'The doctors set out; the referrals arrived. Treatment postponed to the next quarterly plan.',
      },
    ],
  },
  dm_media_scandal: {
    title: 'State TV vs. the Christmas Tree Segment',
    text: 'The flagship channel asks to “temporarily hold” a segment about procurement of Christmas trees for the presidential residences. The journalists have filmed everything already — the only question is who gets to see it: the nation, or just the newsroom.',
    options: [
      {
        label: 'Let the segment air',
        hint: 'Free press, silence in the office',
        result: 'The segment aired. Viewers discussed holiday trees; the opposition asked to see the residence — though nobody knows where it is.',
      },
      {
        label: 'Ban the segment',
        hint: 'Slow and steady keeps the spoiler down',
        result: 'The segment was pulled from the air. The newsroom received a vote of thanks; the viewers received a feeling of holiday.',
        delayed: ['The segment leaked online. Now the whole country watches it — and is angry it was not shown earlier.'],
      },
      {
        label: 'Air it, but as a “success story”',
        hint: 'Control instead of censorship',
        result: 'The segment aired under the headline “How the State Cared About Christmas Trees.” Nobody believed it, but the boss got a bonus.',
      },
    ],
  },
  dm_media_press: {
    title: 'Journalists Demand Freedom of the Press',
    text: 'The press union demands an end to “phone-call” accreditation and the return of the press secretary who “answers every question except the inconvenient ones.” “We want to work, not guess which question is banned today.”',
    options: [
      {
        label: 'Grant the demand',
        hint: 'Freedom and bewilderment',
        result: 'The demand granted: accreditation by examination, press secretary in place. Left alone with freedom, journalists spent a week asking unprepared questions.',
      },
      {
        label: 'Refuse',
        hint: 'Order comes first',
        result: 'The union boycotted press conferences. Deprived of cameras, the president slept a full night for the first time this year.',
      },
      {
        label: 'The right to a “dumb question”',
        hint: 'Formal liberalization',
        result: 'The post of “Official Dumb Question” created. Filled by rotation, by department, on Fridays.',
        delayed: ['After the first “dumb questions,” three newsroom chiefs lost their accreditation — for not knowing the procedure.'],
      },
    ],
  },
  dm_media_ads: {
    title: 'A Media Holding Wants State Advertising',
    text: 'A media holding whose founder is a close friend of the administration asks to redirect state advertising “toward a strategically important partner.” The contract amount has already been calculated — to the penny, friendship interest included.',
    options: [
      {
        label: 'Award the contracts',
        hint: 'Friends will be friends; the budget stays intact',
        result: 'The holding got the ads. Its rating rose from “state” to “state-important” — criticism vanished synchronously.',
      },
      {
        label: 'Refuse',
        hint: 'The friend will take it badly',
        result: 'The holding was refused. The friend did not take it personally — he simply re-registered his yacht under a new flag. But that is a separate story.',
      },
      {
        label: 'Hand out the ads via a “tender”',
        hint: 'Documentary honesty',
        result: 'The tender was held. The winner was chosen in advance, but now it is all on paper — and the paperwork is impeccable.',
      },
    ],
  },
  dm_media_block: {
    title: 'State Holdings See the Enemy in Social Media',
    text: 'State holdings demand a ban on the social network where citizens discuss potato prices: “Online platforms are stealing our audience.” Potatoes, meanwhile, keep getting pricier — no holding has managed to hold their price so far.',
    options: [
      {
        label: 'Ban the social network',
        hint: 'The holdings’ audience will return',
        result: 'The network banned. Potato talk moved to courtyard group chats — where nobody moderates anything.',
        delayed: ['Potato prices are discussed in whispers. In arguments. In places — with threats of shovel confiscation.'],
      },
      {
        label: 'Refuse the holdings',
        hint: 'Potatoes are getting pricier',
        result: 'Refused. The state holdings declared an “information strike”: the programs aired, but without their old enthusiasm.',
      },
      {
        label: 'Throttle the network to 144 kbit/s',
        hint: 'Half-measures that please no one',
        result: 'The network throttled. A potato photo loads in 40 minutes — citizens have time to reconsider their lives, and the holdings realize half-measures do not comfort them.',
      },
    ],
  },
  dm_media_anchor: {
    title: 'The Evening News Anchor Dictates Terms',
    text: 'The evening news anchor, beloved even by his opponents, demands prime time and a raise. “I have grown used to my audience,” he says. The audience, for its part, has grown used to him — and that frightens management.',
    options: [
      {
        label: 'Give him the raise',
        hint: 'Cheap for the ratings',
        result: 'The anchor got a raise and a private office with a fireplace. Viewers got a warmer “good evening.”',
      },
      {
        label: 'Refuse',
        hint: 'Savings and hierarchy',
        result: 'Refused. The anchor keeps going on air with the face of a man who has just been told “no.”',
        delayed: ['The anchor was moved to the morning slot. Half the country woke up grumpy — the other half was still asleep.'],
      },
      {
        label: 'Give him prime time — for the weather forecast',
        hint: 'Personnel rotation',
        result: 'The anchor got the weather slot. He promises everyone sunshine — the only forecast in Ritimbania that always comes true.',
      },
    ],
  },
  dm_media_agents: {
    title: 'State TV Wants “Foreign Agents” Among the Rivals',
    text: 'State channels demand the “foreign agent” label be extended to independent online media: “our rivals are clearly making phone calls to somebody.” The independent newsrooms have already changed domains — and seem to have won.',
    options: [
      {
        label: 'Back the extension',
        hint: 'State channels happy, the West not',
        result: 'The law extended. State channels gained loyal viewers; independent newsrooms gained a domain change and a fresh excuse for scandal.',
      },
      {
        label: 'Refuse the state channels',
        hint: 'Freedom and grumbling',
        result: 'Refused. The state channels grumble: the rivals remain rivals — now with a moral high ground on top.',
      },
      {
        label: 'Give the rivals state ad contracts',
        hint: 'A contract instead of a law',
        result: 'Instead of a law, the rivals were offered state advertising: half agreed, the other half is waiting for better terms.',
      },
    ],
  },
  dm_foreign_gas: {
    title: 'A Partner Sets a Condition: Discounted Gas',
    text: 'The neighboring power sets a condition: a “brotherly” discount on gas in exchange for transit rights, a port, and “information cooperation.” The discount — 10%; the price — the southern wing of the ministry and a few “friendly” concessions on the international stage.',
    options: [
      {
        label: 'Accept the discount',
        hint: 'Cheap now, dear later',
        result: 'Discount secured. Gas got cheaper, and the southern wing of the ministry became a “joint venture.” The paperwork is impeccable, as befits such matters.',
      },
      {
        label: 'Decline politely',
        hint: 'Sovereignty and higher prices',
        result: 'Declined with style. The partner replied with a “courtesy note” — which in diplomacy means a summons to the embassy.',
      },
      {
        label: 'Haggle: discount without the port',
        hint: 'The port stays ours',
        result: 'The haggling worked: discount granted, port retained. The partner smiled, but his eyes stayed narrowed.',
        delayed: ['The discount is “temporarily suspended” — until the port question is resolved. There is no resolution; the suspension is permanent.'],
      },
    ],
  },
  dm_foreign_base: {
    title: 'A Note About a “Historic Corner”',
    text: 'A friendly power has sent a note: a military base requires an “unused corner” of Ritimbania. “A strategically empty spot,” claims the map. The map, however, does not live there.',
    options: [
      {
        label: 'Lease the corner out',
        hint: 'Money and questions',
        result: 'The base leased. The “empty spot” turned out to be a village of 300 residents — relocated “for cultural purposes.”',
      },
      {
        label: 'Refuse firmly',
        hint: 'The corner stays ours',
        result: 'Refused firmly. The partner is already hunting for a “more understanding corner” in a neighboring country.',
      },
      {
        label: 'Lease it as a “scientific laboratory”',
        hint: 'Technically not a base',
        result: 'A “scientific laboratory” appeared on the corner: the scientists study the weather, the weather studies them. Security — around the clock.',
      },
    ],
  },
  dm_foreign_summit: {
    title: 'A Power Demands a Summit in Ritimbania',
    text: 'The great power insists: the peace summit must be held in Ritimbania — “it is your historical mission.” The price of the “mission” equals the annual budget of a small province.',
    options: [
      {
        label: 'Host the summit in style',
        hint: 'Costly, but prestigious',
        result: 'The summit happened. History will remember the handshakes, the carpet, and 4,000 identical lunches. Ritimbania — a center of diplomacy!',
      },
      {
        label: 'Decline politely',
        hint: 'Savings and a sunset',
        result: 'The summit was held in a neighboring country. In the final communiqué Ritimbania was mentioned once — on the list of “regions of concern.”',
      },
      {
        label: 'Co-host it with the neighbor',
        hint: 'Glory shared',
        result: 'The joint summit went off. The carpet — shared, the lunch — different, the photographs — all joint.',
        delayed: ['The neighbor got the headlines, Ritimbania got a negotiating channel. A fair place in history.'],
      },
    ],
  },
  dm_foreign_loan: {
    title: 'The Lender Insists on His Terms',
    text: 'The development bank of a friendly power sets a loan condition “for the sake of friendship”: a low rate, a long term, but the money may only be spent on the lender’s own contractors. Friendship, it turns out, has maintenance terms.',
    options: [
      {
        label: 'Accept the “friendly” tranche',
        hint: 'Money with strings attached',
        result: 'The money arrived and set off at once: for roads, bridges, and “professional development seminars” run by the lender’s country.',
      },
      {
        label: 'Decline with pride',
        hint: 'Sovereignty is worth more',
        result: 'The loan declined. The economy sighed, the partner took offense, but at least the contractors stayed ours — that is, friends of the ministry.',
      },
      {
        label: 'Take half — and haggle',
        hint: 'A compromise with terms',
        result: 'Half taken, half shelved “until the terms improve.” The terms do not improve — that is their business model.',
        delayed: ['The second half is “frozen pending review.” The review is planned “after the review,” while the interest keeps ticking.'],
      },
    ],
  },
  dm_foreign_consulate: {
    title: 'An Ambassador Demands a Consulate',
    text: 'The ambassador of a neighboring power demands: open a consulate in the southern province — “we have 300,000 compatriots there.” There are no compatriots there, but the demand is already registered and “under official review.”',
    options: [
      {
        label: 'Open the consulate',
        hint: 'Friendship, trade, and expenses',
        result: 'The consulate opened. All 300,000 compatriots arrived together — twelve people and a consul who is not looking for them. But the trade volume is up.',
      },
      {
        label: 'Refuse the power',
        hint: 'A polite refusal',
        result: 'Refused. The power recalled its ambassador “for consultations” — the consultations will last at least three years.',
      },
      {
        label: 'Agree, but “with a limited staff”',
        hint: 'Formally — agreement',
        result: 'A consulate with “limited staff” opened: a consul, a driver, and an interpreter who is also the driver.',
      },
    ],
  },
  dm_foreign_sanctions: {
    title: 'Investors Demand the Sanctions Be Lifted',
    text: 'Foreign investors demand “the removal of restrictions and guarantees.” They promise investments, jobs, and “a new image for the country.” The current image, they say, “is a work in progress.”',
    options: [
      {
        label: 'Give guarantees and lift the restrictions',
        hint: 'Investors and displeasure',
        result: 'The guarantees signed. The investors arrived, studied the conditions, and decided to “keep observing.” But at least they came.',
      },
      {
        label: 'Refuse with a patriotic statement',
        hint: 'Sovereign pride',
        result: 'The refusal wrapped in patriotic packaging. The investors left, but the statement was downloaded two million times.',
      },
      {
        label: 'Partial relief for the sake of “partnership”',
        hint: 'Partnership with conditions',
        result: 'The partnership concluded. Its first condition — “harmonization of legislation” — is already underway.',
        delayed: ['The harmonization of legislation was brisk: the first bill passed, the second is “under review for working purposes.”'],
      },
    ],
  },
};
