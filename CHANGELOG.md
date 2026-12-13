# Changelog

## [3.2.1](https://github.com/devmatsu/personal-portfolio/compare/v3.2.0...v3.2.1) (2026-12-13)


### Bug Fixes

* command palette, mobile header and contact accessibility and behaviour fixes ([26816a6](https://github.com/devmatsu/personal-portfolio/commit/26816a6f1a1fa5546eb24f688dfe7a57d451ad16))
* **contact:** keep the email address out of the shipped JavaScript ([a3c30a5](https://github.com/devmatsu/personal-portfolio/commit/a3c30a5ad3ed0ca489fce22813d77027bed27955))
* **home:** count the Overview years on the day the page is read ([c7785f1](https://github.com/devmatsu/personal-portfolio/commit/c7785f171aec4477db4780dc93d92b057fa6b15a))
* leave the canonical URL and og:url off the 404 page ([d21589c](https://github.com/devmatsu/personal-portfolio/commit/d21589c181c4ba2e348606dde0f6e8d6b608f83c))
* **nav:** close the mobile menu when search opens ([a076ace](https://github.com/devmatsu/personal-portfolio/commit/a076acecb45c91b40f68428eae1d043e5dbfc0a9))
* **nav:** Tab through the header in the order it is shown ([ad84e9b](https://github.com/devmatsu/personal-portfolio/commit/ad84e9bb2f00b05fdb2e2d2620685abf5d642112))
* **palette:** group results under labelled groups and announce the count ([1b2d42e](https://github.com/devmatsu/personal-portfolio/commit/1b2d42e5adc7409ae4ac738faf7504535f0d096b))
* **palette:** highlight the first row each time search opens ([ea7eb5f](https://github.com/devmatsu/personal-portfolio/commit/ea7eb5f5a68551eaf8f362a8c8e1ca739106017c))
* **palette:** leave other dialogs and text fields their keys ([4c92a56](https://github.com/devmatsu/personal-portfolio/commit/4c92a567f198d5d3df1d36c84944096434bf349f))
* **palette:** return focus to a visible header control when search closes ([26be350](https://github.com/devmatsu/personal-portfolio/commit/26be350f654ad1cdadd1ad109846e6b848f93bde))
* **poker:** made hand wraps instead of being cut off on 320px screens ([6a7049a](https://github.com/devmatsu/personal-portfolio/commit/6a7049a77a8464d2744ea4ef0d95095e7c166bef))
* **poker:** screen readers hear each player's equity once it is calculated ([a559296](https://github.com/devmatsu/personal-portfolio/commit/a5592960dddf95171bab63c641cd43f72ceed9bc))
* **poker:** status never reads out dashes right after the table changes ([9fd9794](https://github.com/devmatsu/personal-portfolio/commit/9fd9794e635d7e3b36e0097edb1a7ce17a42a32d))
* **pomodoro:** progress ring stays with the running countdown when a duration changes ([b0ed2b9](https://github.com/devmatsu/personal-portfolio/commit/b0ed2b9cfb7083d5dbac24e1451d9bef37573b31))
* **pomodoro:** session dots are announced as one image with their count ([cd02f83](https://github.com/devmatsu/personal-portfolio/commit/cd02f834b2b9304cb3a25ff793e1e03aab4d3cc3))
* **rubik:** clock shows 0:00.00 after deleting the last solve ([99ec0ad](https://github.com/devmatsu/personal-portfolio/commit/99ec0ad71be1e43315712eaa01a71a26d76f3319))
* **rubik:** screen readers hear the clock's time and each finished solve ([2f225c7](https://github.com/devmatsu/personal-portfolio/commit/2f225c709d0bfe97ab07f1ce6c642ccf20b3054e))
* **widgets:** announce results, survive corrupt saved state and keep keyboard focus ([c28ce22](https://github.com/devmatsu/personal-portfolio/commit/c28ce22d769b0c5a137bd7e4e2a318f061ebd28b))
* **widgets:** corrupt saved Pomodoro settings and Rubik solves fall back to sane values ([2882ea0](https://github.com/devmatsu/personal-portfolio/commit/2882ea05ec34692acd34db303399f4b9b7f90f53))
* **widgets:** Flip and Spin keep keyboard focus while the coin or wheel is moving ([cbaaf6f](https://github.com/devmatsu/personal-portfolio/commit/cbaaf6f5b4b0310c2497aa845f8334fd22b2780b))
* **widgets:** saved negative Pomodoro times or counts and Rubik solve times fall back to sane values ([0666a61](https://github.com/devmatsu/personal-portfolio/commit/0666a618d473146242b69d078835c4231a06a3bd))
* **writing:** announce that the dev.to link on a post opens in a new tab ([692835f](https://github.com/devmatsu/personal-portfolio/commit/692835fb47635f202b0c8268300e2a91a021c979))
* **writing:** give post pages one h1, drop empty heading links and make code blocks focusable ([3690242](https://github.com/devmatsu/personal-portfolio/commit/3690242078ed902b4ad7172c25cedb4ed60827f6))
* **writing:** give post pages one h1, drop empty heading links and make code blocks focusable ([ee37f75](https://github.com/devmatsu/personal-portfolio/commit/ee37f7588bd729c7566294efcc7db3af6474a9a2))

## [3.2.0](https://github.com/devmatsu/personal-portfolio/compare/v3.1.2...v3.2.0) (2026-12-08)


### Features

* **poker:** show every player's equity by street and their outs ([5490360](https://github.com/devmatsu/personal-portfolio/commit/549036082c7dbf3dc116d234cfbfaca6e7f8ed4b))
* **poker:** show every player's equity by street and their outs ([096086c](https://github.com/devmatsu/personal-portfolio/commit/096086cbab4570452a41f382e9e6167ad5513efe))


### Bug Fixes

* **poker:** keep keyboard focus on a pickable card when the deck changes slot ([c9e700e](https://github.com/devmatsu/personal-portfolio/commit/c9e700e1f5573449b406479638b46046284920a8))
* **widgets:** keep the widget switcher and back link on one row on phones ([2a32879](https://github.com/devmatsu/personal-portfolio/commit/2a32879ebd47af22eb34f5bbb7dfbf686db26ba0))
* **widgets:** keep the widget switcher and back link on one row on phones ([cf49f64](https://github.com/devmatsu/personal-portfolio/commit/cf49f64d9cdd0ca0d3a529dfad8297a233b60c01))

## [3.1.2](https://github.com/devmatsu/personal-portfolio/compare/v3.1.1...v3.1.2) (2026-11-08)


### Bug Fixes

* **wheel:** spinning on a phone no longer pushes the page sideways ([a2a2556](https://github.com/devmatsu/personal-portfolio/commit/a2a2556ac024386d8a3a4cd1d64afa9789977c55))
* **wheel:** spinning on a phone no longer pushes the page sideways ([0644a9e](https://github.com/devmatsu/personal-portfolio/commit/0644a9efd2ec4e9b4a7d80a2aacb9ef7531dc262)), closes [#59](https://github.com/devmatsu/personal-portfolio/issues/59)

## [3.1.1](https://github.com/devmatsu/personal-portfolio/compare/v3.1.0...v3.1.1) (2026-10-26)


### Bug Fixes

* **writing:** rebuild the site daily when dev.to has a new post ([4e81fe2](https://github.com/devmatsu/personal-portfolio/commit/4e81fe26befb575b7f87897014d50dec26cfa1c2))

## [3.1.0](https://github.com/devmatsu/personal-portfolio/compare/v3.0.0...v3.1.0) (2026-10-21)


### Features

* **coin:** a real silver coin that tosses, with HEADS / TAILS first ([0bb6cde](https://github.com/devmatsu/personal-portfolio/commit/0bb6cde4d29d7e946ee461edcd1f7b8c01b9e643)), closes [#41](https://github.com/devmatsu/personal-portfolio/issues/41)
* **experience:** drop Microsoft LUIS from TQS, add AI Agents to 1Global ([e504aac](https://github.com/devmatsu/personal-portfolio/commit/e504aac1ac165e108d857c39eef50c60e93129a4)), closes [#23](https://github.com/devmatsu/personal-portfolio/issues/23)
* **footer:** show the released version and link to its release notes ([b4219ad](https://github.com/devmatsu/personal-portfolio/commit/b4219ad5470f0fc4f5098c49d49366037867875d))
* **hosting:** security headers and a year-long cache for hashed assets ([188f7b6](https://github.com/devmatsu/personal-portfolio/commit/188f7b6d0ffd54c1717c8720bb0a5f396ebb9687))
* match the link preview title and description to the current hero ([d7b43d1](https://github.com/devmatsu/personal-portfolio/commit/d7b43d163e37da055efe082ea2bbf0cbf5f9a557))
* **security:** add a hash-based Content-Security-Policy ([b8dd395](https://github.com/devmatsu/personal-portfolio/commit/b8dd39565d0ed458d4a3b508a0b71346b4747360))
* replace the Vite-based favicon with an amber prompt mark (&gt;_) ([3e6cd87](https://github.com/devmatsu/personal-portfolio/commit/3e6cd87faa728537b45ed112fdf6db2b0de8a86e)), closes [#36](https://github.com/devmatsu/personal-portfolio/issues/36)
* **wheel:** a still, rounded pointer and a plain rim ([2d1be69](https://github.com/devmatsu/personal-portfolio/commit/2d1be69f2df79276d4be5762b1b1e293f7977b2b)), closes [#45](https://github.com/devmatsu/personal-portfolio/issues/45)
* **wheel:** land anywhere in the winning slice, leaning toward its edges ([9c1aa09](https://github.com/devmatsu/personal-portfolio/commit/9c1aa09ebc5a4d2cfca67104098e164cc18ce2af))
* **wheel:** winner shown over the wheel and colourblind-safe colours ([7d605aa](https://github.com/devmatsu/personal-portfolio/commit/7d605aa1d61d0b61abaa3d75382114b1c7db9e81)), closes [#45](https://github.com/devmatsu/personal-portfolio/issues/45)
* **widgets:** add a coin flip ([205fe6e](https://github.com/devmatsu/personal-portfolio/commit/205fe6e0f534030fc4440db8e4aee84e59c7931b)), closes [#19](https://github.com/devmatsu/personal-portfolio/issues/19)
* **widgets:** rename Roulette to Wheel ([139d1bb](https://github.com/devmatsu/personal-portfolio/commit/139d1bb91ad40fdf1b4d32093fc5dbcd158a4b34)), closes [#43](https://github.com/devmatsu/personal-portfolio/issues/43)


### Bug Fixes

* **404:** open search without an inline onclick handler ([49e52bf](https://github.com/devmatsu/personal-portfolio/commit/49e52bf2d160a7dc7290a9c31214835b36af1538))
* cross-fade between pages instead of blinking through the background ([f13ff95](https://github.com/devmatsu/personal-portfolio/commit/f13ff955aa8a348f80d7621dc5f61fbdc0888659)), closes [#39](https://github.com/devmatsu/personal-portfolio/issues/39)
* **home:** make the terminal's plan line match the repo ([5760005](https://github.com/devmatsu/personal-portfolio/commit/57600053ffc91a3647eb4a25f11e273165445999)), closes [#25](https://github.com/devmatsu/personal-portfolio/issues/25)
* **nav:** start the narrow-screen menu collapsed from the first paint ([997a3b1](https://github.com/devmatsu/personal-portfolio/commit/997a3b1d0a6b6242371199de848576483f9feb9f)), closes [#21](https://github.com/devmatsu/personal-portfolio/issues/21)
* **palette:** bring the hint back when typing after copying the email ([67ac26f](https://github.com/devmatsu/personal-portfolio/commit/67ac26f4f8f0859c6479fd5f8cf7da2cfe33c02c)), closes [#27](https://github.com/devmatsu/personal-portfolio/issues/27)
* **roulette:** stop highlighting the next option after removing the winner ([f7f3af4](https://github.com/devmatsu/personal-portfolio/commit/f7f3af47c473330bd40f0fe67203d6b00622f4f2))
* **rubik:** start the solve with Space after clicking the inspection toggle ([e3e0ae9](https://github.com/devmatsu/personal-portfolio/commit/e3e0ae91cdab2151bd3f642424204e42fe1b53f4))
* **widgets:** let the switcher fit five widgets on narrow phones ([bd7570c](https://github.com/devmatsu/personal-portfolio/commit/bd7570c7815e7b7a890903580fd8cce324c1b67e))
* **writing:** retry dev.to server errors and dropped connections during the build ([9377555](https://github.com/devmatsu/personal-portfolio/commit/93775551caa196bee2e7a41f6fdc630b27ae7c16))


### Performance

* preload the Latin Geist fonts from the HTML ([b8bcaaa](https://github.com/devmatsu/personal-portfolio/commit/b8bcaaaa21b09ee52cad0e72320d7ac27ca98a67))
