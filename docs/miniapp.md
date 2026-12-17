# WeChat mini-program client

The mini-program lives in `miniapp/` and targets WeChat only:

- Taro 4.3.3
- React 18 + TypeScript
- NutUI React Taro 4.0.0-beta.9
- Webpack 5.91.0

The visual language is the existing club UI translated to native mini-program components. Cards, warm surfaces, pathway colors, compact status tags and the five-squad board remain the same. Web-only shadcn/ReUI components are not imported. The current pages use Taro native controls.

## Development

```powershell
cd miniapp
npm install
$env:TARO_APP_API_BASE = 'https://club.example.com'
npm run dev:weapp
```

Open `miniapp/` in WeChat DevTools; `project.config.json` points to the generated `dist/` directory. For a release build use `npm run build:weapp`. Keep both `setting.es6` and `setting.enhance` disabled: Taro already transpiles the bundle, and DevTools enhanced compilation caused module loading errors when switching pages. The API host must be HTTPS and registered in the WeChat request domain list. The backend remains the existing Go + PostgreSQL service.

Each protected page checks the session whenever it becomes visible. A missing session or API response with status 401 automatically clears the protected page stack and opens the login page; no login prompt button is required. The login button uses a bundled WeChat icon without requesting a remote image.

The tabs are Characters, Clubs, Overview (center), Schedule, and My Account.
Overview contains club statistics and upcoming activities; My Account contains
account details, settings and sign-out. Clubs and Characters use matching list,
empty-state and plus-button patterns. Only platform administrators can create
clubs; every signed-in user can create characters. Club creation selects a region,
name and one owner (the current account by default, replaceable through user search).
Character creation uses the same fixed region list and shows sequence names such as
观众 and 学徒 in the pathway selector.

Club and character cards open independent detail pages with native back navigation.
Club details show membership actions, members, upcoming activities and bound
characters. Character details show the profile and loadout, with editing and club
binding available from that page. Returning to a list refreshes its contents.

Club owners and club administrators can create an activity under 近期活动.
Pick a weekday and an activity preset (战略 tags are saved with the event), or
choose 自定义 to enter the activity name. Presets select the next occurrence but
do not create a recurring event. The activity date is picked from a calendar
that disables past dates and days when the chosen preset is not available.
Start, registration cutoff, and gathering share that date. The latter two
default to four hours and 30 minutes before the start (no earlier than midnight)
and can be edited in the time fields.
If today's default cutoff has passed, adjust it before creating today's event.
The form and schedule display Beijing time (UTC+8) and the API stores timestamps.
Created activities also appear in the Schedule tab. Game schedules are not imported automatically.

Character details provide separate editors for sealed artifacts, marionettes and
contacts, including levels and default selections. Artifacts use three category
tabs (攻击/防御/特化), each showing six icon tiles with grades 3, 2 and 1 (highest).
Unconfigured artifacts start at grade 3; their grade picker has no arrow indicator.
Marionettes and contacts show every icon with a level picker, without an add step.
Marionette levels use numeric input from 0 to 50; 0 removes ownership and clears
the carried skill. Puppet skill tiers advance every ten levels, from 一阶 at level
0 to 六阶 at level 50. Contacts select 未学习 or 0–5星; a 0-star contact is learned
and may be carried. The detail row shows the character name on the left and the
skill with its tier/stars on the right, using the same type size. Carried and empty rows
share the same fixed height.
Defaults allow one artifact per category, one marionette and one contact. Picking
another artifact in the same category replaces the carried artifact. Changing an owned item's level updates
its default; removing it clears the default. The default configuration contains
specialized skills: healing talent 安抚 supports 愈心 and 非愈心; other talents
show a disabled pending state. The former healing-category summary is removed.
Default talent is displayed and edited only in the default configuration. Creating
or editing a character contains its basic fields; a new pathway initializes a
compatible talent, which can then be changed in the default configuration.
The default configuration shows only talent and specialization. Separate inventory
cards show the carried items: three fixed artifact rows (one per category, including
empty rows), one marionette skill and one contact skill. Their grid editors select
the carried items and grades. Character inputs use a padded outer container and a
fixed-height native input to keep values and placeholders vertically aligned.

The client calls `wx.login()` through Taro and exchanges the one-time code at `/api/auth/wechat`. The Go service calls WeChat's `jscode2session`, creates or reuses the account by `openid`, and returns the same seven-day HttpOnly session cookie used by the rest of the API. Set `WECHAT_APPID` and `WECHAT_APP_SECRET` in the Go service environment before using the authorization button. The username/password endpoints remain available for migration and API compatibility.

The lineup board uses touch events instead of browser drag APIs. Press a candidate, release it on a slot, and the existing server revision check handles concurrent administrator edits. Pathway tags are available on the character page and lineup candidate pool. New activities default to three teams; managers can add or remove teams from the lineup screen.

