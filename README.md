# Calorie Run App: Calorie tracking x Coros Integration using Claude

Calorie tracking tool created using Claude to track my calorie expenditure during half marathon and marathon training.

Synced with my Coros running watch for data trends and performance optimization.

<img src="https://raw.githubusercontent.com/KennethManzi1/calorie-tracker/phone-app/flame-192.png" width="96" alt="Calorie Run logo, an orange flame with a pulse line">

**Calorie Run**, the [phone app](https://kennethmanzi1.github.io/calorie-tracker/)

## What it does

- **Log food by photo.** Take a picture and Claude estimates the calories, protein, carbs and fat. You check the numbers before saving. You can also type food in, or tap a recent one to add it again.
- **Option to Sync your COROS watch if you have it.** It reads daily calories burned, sleep, HRV, heart rate, stress, training load, workouts, planned workouts and personal records. This is done because Coros has the ability to connect to AI through an MCP. More info can be found [here](https://support.coros.com/hc/en-us/articles/50841795180948-Connect-Your-COROS-to-AI)
  
- **Set a goal that follows your training.** Each day's calorie goal is 500 below what you burn, and never under 2,000. You can type a fixed goal instead.
- **Show trends.** See 14 days of calories and 60 days of weight.
- **Explain weight changes.** The Why tab compares what you eat with what you burn, and looks at late eating, weekends and your biggest foods.

## Two ways to use it

- **Option 1: Calorie Run, the [phone app](https://kennethmanzi1.github.io/calorie-tracker/).** Start here. It's free to install and doesn't need a Claude plan.
- **Option 2: a Claude artifact.** The same tracker running inside Claude, for people who already pay for a Claude plan.

| | Option 1: [Calorie Run](https://kennethmanzi1.github.io/calorie-tracker/) | Option 2: Claude artifact |
| --- | --- | --- |
| Runs in | Your phone, from a home screen icon | [Claude](https://claude.ai) |
| Claude plan | Not needed | Paid plan (Pro or higher) |
| Photo estimates | Need your own Claude API key, paid per photo | Included in your Claude usage |
| Your log is saved | On your phone only | To your Claude account |
| Code | [`phone-app` branch](https://github.com/KennethManzi1/calorie-tracker/tree/phone-app) | `index.html` on `main` |

The two options don't share data, so pick one for your log. Both can sync a COROS watch. Without one, you can type in your calories burned.

## Option 1: Install Calorie Run

1. Open https://kennethmanzi1.github.io/calorie-tracker/ in Safari on iPhone, or Chrome on Android.
2. On iPhone, tap Share, then **Add to Home Screen**. On Android, open the menu, then tap **Add to Home screen**.
3. Open the app from its new icon and go to **Setup**.
4. **Fill in your numbers** and tap **Save**. Add your target weight, and check the activity level and macro targets, which start at general values.
5. **If you have a Coros watch like I do. Tap Connect COROS** and sign in with your COROS account. The app uses COROS's US service, so accounts from other regions may not work.
6. **For photo estimates (optional),** create a [Claude API key](https://platform.claude.com/settings/keys), paste it under **Photo estimates** and tap **Save key**. Anthropic charges the key for each photo, so set a low spend limit. Without a key, you can still attach photos and type the numbers.
7. **Log a weigh-in on the Today tab.** The app needs your weight to work out what you burn.

It has been used on an iPhone. Android hasn't been tested yet.

**Back up your log.** It's saved only on your phone, so deleting the app deletes it. Tap **Save a backup** in Setup now and then, and use **Load a backup** to bring it back. Backups leave out your COROS sign-in and API key.

### Host your own copy

1. Fork this repository and untick **Copy the `main` branch only**, so you get `phone-app` too.
2. In your fork, go to Settings, then Pages. Under **Branch**, pick `phone-app` and `/ (root)`, then tap **Save**.
3. After a few minutes, open the address GitHub shows there.

There is nothing to build and no server to run.

## Option 2: Set it up as a Claude artifact

An artifact is a small app that runs inside Claude. This option gives you photo estimates without an API key, because they use your Claude plan.

**You need a paid Claude plan (Pro or higher),** because COROS sync and saving to your account aren't available to artifacts on the Free plan. Set up your own copy instead of using someone else's link: COROS sync doesn't work for people outside the owner's Claude organization, and photo estimates and saving may not work either.

These steps have not been tested by a second person yet.

1. **If you have a Coros watch like I do. Connect COROS.** In Claude, go to Settings, then Connectors. Search for COROS, select Connect and sign in. Keep the name `COROS`, because the app looks for it.
2. **Download `index.html`** from the `main` branch of this repository.
3. **Start a new chat in Claude**, attach the file and send this:

   ```text
   Publish the attached index.html as my own private artifact. Don't change the code.
   It needs these artifact capabilities: db, user, assets, sample with images, and
   mcp for my COROS connector with these tools: queryDailyHealthData, queryUserInfo,
   queryEvoLab, querySleepOverview, querySleepHrv, querySportRecords,
   queryPersonalRecords, queryTrainingSchedule.
   ```

4. **Open the artifact** and allow it to use COROS and Claude when asked.
5. **Go to the Setup tab and fill in your numbers.** COROS can fill in your age, sex and height. Add your target weight yourself, and check the activity level and macro targets, which start at general values.
6. **Log a weigh-in on the Today tab.** The app needs your weight to work out what you burn.

## Using it day to day

These work the same in both options.

1. If you have a Coros watch like I do. Sync your watch with the COROS phone app. The app syncs when you open it, or when you tap **Sync COROS**.
2. Under **Add food**, take or choose a photo, check the estimate, and tap **Add**.
3. Weigh in a few times a week.
4. Check the **Why** tab once you have at least 3 full days of food and 3 weigh-ins spread over a week. Ten or more full days out of 14 gives a better answer.

If you don't use a COROS watch, type a daily calorie goal in Setup. Otherwise today's goal will usually stay at 2,000.

## Good to know

- **Photo calories are estimates.** Oil, sauces and portion sizes are easy to miss.
- **COROS reports active calories only.** The app adds an estimate of your resting burn, based on your weight, height, age and sex.
- **The automatic goal won't suit everyone.** The 500 calorie cut and 2,000 minimum are built in. If you are smaller or less active, 2,000 may be more than you burn, so type your own goal.
- **Units are US only:** pounds, feet and miles.
- **This is not medical advice.** Talk to a doctor or dietitian before a big change in how you eat, especially during heavy training.

## Your data

**Calorie Run** keeps your log, photos, COROS sign-in and API key on your phone. There is no account and no server of ours. The app talks directly to COROS for your stats, and to Anthropic for photo estimates if you add a key. GitHub hosts the page, and Google supplies its fonts. Anyone can open the web address, but they get their own empty log, not yours.

**The Claude artifact** saves your log to your Claude account and caches it in your browser. Photos you take are sent to Claude for the estimate and stored with your artifact. Keep the artifact private, because people you make Editors can see its uploaded photos.

To take your log with you, use **Copy everything as CSV** in Setup. It includes food, weight and calories burned, but not photos or the other COROS stats. In Calorie Run, **Save a backup** includes those too.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| "COROS isn't connected" | Calorie Run: tap **Connect COROS** in Setup. Claude artifact: connect it in Claude under Settings, Connectors. |
| "COROS needs you to sign in again" | Do the same again. |
| Sync works but shows no calories | Open the COROS phone app to sync your watch, then tap **Sync COROS**. |
| Calorie Run: photos don't get an estimate | Add a Claude API key in Setup, and check that the API account has credit. |
| Calorie Run: an update or new logo isn't showing | Updates can take 10 minutes, then reopen the app. For a new logo, save a backup, add the app to your home screen again, load the backup, then delete the old one. |
| Claude artifact: no photo buttons | Open the tracker as an artifact in Claude while signed in, and check that your copy was published with the capabilities in step 3. |
