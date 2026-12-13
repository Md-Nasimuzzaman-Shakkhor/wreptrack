-- WRepTrack · Migration 9 — exercise library content and personal (custom) exercises (Phase 4).
--   * Shared catalogue: adds the description and the illustration path for the 72 seeded exercises.
--   * Custom exercises: a user may create, rename (name + description) and delete ONLY their own. Muscle group,
--     equipment and weight convention can NOT be changed later (that would silently change what past weights mean).
--   * At most 30 custom exercises per user; names unique per user (ignoring case).
--   * Removing a custom exercise also removes it from the user's routines (assignments only, never saved weights).

update public.exercises e
set description = v.description, illustration_path = v.path
from (values
  ('lat-pulldown', '/exercises/back/lat-pulldown.svg', 'Sit with your thighs locked under the pad and pull the bar down to your upper chest, leading with your elbows. Control the bar back up until your arms are long.'),
  ('wide-grip-lat-pulldown', '/exercises/back/wide-grip-lat-pulldown.svg', 'Take an overhand grip well outside shoulder width and pull the bar to your collarbone. The wide grip puts extra focus on the outer back.'),
  ('close-grip-lat-pulldown', '/exercises/back/close-grip-lat-pulldown.svg', 'Use a narrow or V-shaped handle and pull it to your upper chest with your elbows close to your sides. Stretch fully at the top of every rep.'),
  ('seated-cable-row', '/exercises/back/seated-cable-row.svg', 'Sit tall with your feet on the plate and pull the handle to your stomach, squeezing your shoulder blades together. Let your arms reach forward under control.'),
  ('chest-supported-row', '/exercises/back/chest-supported-row.svg', 'Rest your chest on the pad so your lower back stays out of the movement, then row the handles back and squeeze. A strict way to train the upper back.'),
  ('barbell-bent-over-row', '/exercises/back/barbell-bent-over-row.svg', 'Hinge forward with a flat back and pull the bar to your lower ribs. Keep your hips and torso still and lower the bar until your arms are straight.'),
  ('single-arm-dumbbell-row', '/exercises/back/single-arm-dumbbell-row.svg', 'Support yourself on a bench with one hand and knee, then row the dumbbell up toward your hip. Keep your shoulders square and finish each side before switching.'),
  ('t-bar-row', '/exercises/back/t-bar-row.svg', 'Straddle the bar, hinge forward and pull the loaded end toward your chest. Keep your back flat and your elbows tracking close to your body.'),
  ('straight-arm-pulldown', '/exercises/back/straight-arm-pulldown.svg', 'Stand facing the high pulley with straight arms and sweep the bar down to your thighs. Your lats do the work, so keep your elbows almost locked.'),
  ('assisted-pull-up', '/exercises/back/assisted-pull-up.svg', 'Kneel on the assist pad and pull your chin over the bar. A heavier assistance setting makes it easier, so progress means using less assistance.'),
  ('pull-up', '/exercises/back/pull-up.svg', 'Hang from the bar with an overhand grip and pull until your chin clears it, then lower under control. Add weight only when bodyweight reps feel easy.'),
  ('deadlift', '/exercises/back/deadlift.svg', 'Stand with the bar over mid-foot, grip it, brace your core and push the floor away until you stand tall. Lower it by pushing your hips back with a flat back.'),
  ('barbell-bench-press', '/exercises/chest/barbell-bench-press.svg', 'Lie on the bench with your feet planted, lower the bar to your mid chest and press it back up over your shoulders. Keep your shoulder blades pinched together.'),
  ('incline-barbell-press', '/exercises/chest/incline-barbell-press.svg', 'Press the bar from your upper chest on an inclined bench. The slope shifts more of the work to the upper chest and front of the shoulders.'),
  ('decline-bench-press', '/exercises/chest/decline-bench-press.svg', 'Lie on a downward-angled bench and press the bar from your lower chest. Use a spotter or safeties, because the position makes bailing out harder.'),
  ('flat-dumbbell-press', '/exercises/chest/flat-dumbbell-press.svg', 'Press a dumbbell in each hand from chest level to above your shoulders. The free path lets each arm work on its own and gives a deeper stretch.'),
  ('incline-dumbbell-press', '/exercises/chest/incline-dumbbell-press.svg', 'Press two dumbbells upward on an inclined bench, keeping your wrists stacked over your elbows. Great for building the upper chest.'),
  ('dumbbell-chest-fly', '/exercises/chest/dumbbell-chest-fly.svg', 'Lie on a bench and open your arms wide with a soft bend in the elbows, then bring the dumbbells together over your chest. Stop when you feel a stretch, not a strain.'),
  ('cable-chest-fly', '/exercises/chest/cable-chest-fly.svg', 'Stand between the pulleys and draw the handles together in front of your chest in a wide hugging arc. The cable keeps tension on the chest all the way through.'),
  ('pec-deck-fly', '/exercises/chest/pec-deck-fly.svg', 'Sit with your back against the pad and bring the handles together in front of you. Keep your chest up and your shoulders down.'),
  ('push-ups', '/exercises/chest/push-ups.svg', 'With your hands under your shoulders and your body in a straight line, lower your chest to just above the floor and press back up. Add load only if you can do it cleanly.'),
  ('machine-chest-press', '/exercises/chest/machine-chest-press.svg', 'Sit against the pad and push the handles straight out in front of you, then return slowly. A stable, easy-to-load way to work the chest.'),
  ('smith-machine-bench-press', '/exercises/chest/smith-machine-bench-press.svg', 'Press the guided bar from your chest on a flat bench. The fixed path steadies the bar, so you can focus on pushing hard.'),
  ('cable-crossover', '/exercises/chest/cable-crossover.svg', 'Stand with the pulleys set high, step forward and bring the handles down and together in front of your hips. Finish with a brief squeeze for the lower chest.'),
  ('seated-shoulder-press', '/exercises/shoulders/seated-shoulder-press.svg', 'Sit with your back supported and press a dumbbell in each hand from shoulder height to overhead. Keep your ribs down and avoid arching your back.'),
  ('standing-barbell-press', '/exercises/shoulders/standing-barbell-press.svg', 'Press the bar from your collarbone to overhead, moving your head out of the way. Squeeze your glutes and keep your body tall and steady.'),
  ('dumbbell-shoulder-press', '/exercises/shoulders/dumbbell-shoulder-press.svg', 'Press two dumbbells overhead from shoulder height and lower them with control. Each arm works independently.'),
  ('arnold-press', '/exercises/shoulders/arnold-press.svg', 'Start with the dumbbells in front of your chest, palms facing you, then rotate your palms forward as you press up. The turn works the shoulder through a longer range.'),
  ('dumbbell-lateral-raise', '/exercises/shoulders/dumbbell-lateral-raise.svg', 'Raise the dumbbells out to your sides until your arms reach shoulder height, leading with your elbows. Go light and avoid swinging.'),
  ('cable-lateral-raise', '/exercises/shoulders/cable-lateral-raise.svg', 'Stand side-on to a low pulley and lift the handle out to the side. The cable keeps constant tension on the side of the shoulder.'),
  ('front-dumbbell-raise', '/exercises/shoulders/front-dumbbell-raise.svg', 'Lift a dumbbell straight in front of you to shoulder height with a soft elbow, then lower slowly. Keep your torso still.'),
  ('rear-delt-fly', '/exercises/shoulders/rear-delt-fly.svg', 'Hinge forward with a flat back and raise the dumbbells out to the sides, squeezing your shoulder blades. Light weights work best here.'),
  ('reverse-pec-deck', '/exercises/shoulders/reverse-pec-deck.svg', 'Face the pad and pull the handles back and out to the sides. This trains the rear of the shoulders without stressing your lower back.'),
  ('face-pull', '/exercises/shoulders/face-pull.svg', 'Pull the rope toward your face with your elbows high and your hands splitting apart at the end. A good move for rear shoulders and posture.'),
  ('upright-row', '/exercises/shoulders/upright-row.svg', 'Pull the bar up along your body to chest height with your elbows leading. Use a comfortable grip width and stop where your shoulders feel fine.'),
  ('machine-shoulder-press', '/exercises/shoulders/machine-shoulder-press.svg', 'Sit against the pad and push the handles overhead. The machine guides the path, which makes it simple to load and to push close to failure.'),
  ('standing-barbell-curl', '/exercises/biceps/standing-barbell-curl.svg', 'Stand tall and curl the bar up toward your shoulders without swinging, then lower it slowly. Keep your elbows pinned near your sides.'),
  ('ez-bar-curl', '/exercises/biceps/ez-bar-curl.svg', 'Curl the angled bar with your hands on the slanted grips. The angle is kinder to your wrists than a straight bar.'),
  ('dumbbell-biceps-curl', '/exercises/biceps/dumbbell-biceps-curl.svg', 'Curl a dumbbell in each hand, turning your palms up as you lift. You can curl both arms together or take turns.'),
  ('hammer-curl', '/exercises/biceps/hammer-curl.svg', 'Curl the dumbbells with your palms facing each other, like holding a hammer. It works the biceps and the forearm muscles beside them.'),
  ('incline-dumbbell-curl', '/exercises/biceps/incline-dumbbell-curl.svg', 'Sit back on an inclined bench with your arms hanging, then curl up. The stretched start position challenges the biceps through a long range.'),
  ('preacher-curl', '/exercises/biceps/preacher-curl.svg', 'Rest your upper arms on the angled pad and curl the bar up. The pad stops you from swinging, so every rep is strict.'),
  ('cable-biceps-curl', '/exercises/biceps/cable-biceps-curl.svg', 'Face a low pulley and curl the handle toward your shoulders. The cable keeps the biceps under tension from the first inch to the last.'),
  ('concentration-curl', '/exercises/biceps/concentration-curl.svg', 'Sit with your elbow braced on your inner thigh and curl a single dumbbell up. The braced position removes momentum and focuses the work.'),
  ('spider-curl', '/exercises/biceps/spider-curl.svg', 'Lie chest-down on an inclined bench with your arms hanging forward and curl the weights up. Your upper arms stay vertical, so there is no cheating.'),
  ('reverse-curl', '/exercises/biceps/reverse-curl.svg', 'Curl the bar with an overhand grip. It trains the muscle on top of the forearm along with the biceps, so use a lighter weight.'),
  ('cross-body-hammer-curl', '/exercises/biceps/cross-body-hammer-curl.svg', 'Curl the dumbbell across your body toward the opposite shoulder with your palm facing in. It builds the muscle that adds thickness to the upper arm.'),
  ('machine-biceps-curl', '/exercises/biceps/machine-biceps-curl.svg', 'Sit with your arms on the pad and curl the handles toward your shoulders. A steady, easy-to-load option for finishing the biceps.'),
  ('cable-triceps-pushdown', '/exercises/triceps/cable-triceps-pushdown.svg', 'Stand at a high pulley with your elbows tucked and push the bar down until your arms are straight. Let it rise only until your forearms are level.'),
  ('rope-pushdown', '/exercises/triceps/rope-pushdown.svg', 'Push the rope down and pull the ends apart at the bottom. The split at the end gives the triceps a harder squeeze than a straight bar.'),
  ('overhead-cable-extension', '/exercises/triceps/overhead-cable-extension.svg', 'Face away from a low pulley and extend your arms overhead. The overhead position stretches the long head of the triceps.'),
  ('dumbbell-overhead-extension', '/exercises/triceps/dumbbell-overhead-extension.svg', 'Hold one dumbbell with both hands overhead, lower it behind your head by bending your elbows, then straighten your arms. Keep your elbows pointing forward.'),
  ('skull-crushers', '/exercises/triceps/skull-crushers.svg', 'Lie on a bench and lower the bar toward your forehead by bending only at the elbows, then extend back up. Use a spotter or a weight you can control.'),
  ('close-grip-bench-press', '/exercises/triceps/close-grip-bench-press.svg', 'Bench press with your hands about shoulder-width apart and elbows tucked. The narrower grip moves much of the work to the triceps.'),
  ('triceps-kickback', '/exercises/triceps/triceps-kickback.svg', 'Hinge forward with your upper arm held against your side and straighten your elbow to push the dumbbell back. Light weights and a pause at the top work best.'),
  ('diamond-push-up', '/exercises/triceps/diamond-push-up.svg', 'Place your hands close together under your chest so your thumbs and index fingers form a diamond, then push up. A tougher push-up for the triceps.'),
  ('ez-bar-skull-crusher', '/exercises/triceps/ez-bar-skull-crusher.svg', 'Lower the angled bar toward your forehead and press it back up. The curved grips are easier on the wrists than a straight bar.'),
  ('single-arm-cable-extension', '/exercises/triceps/single-arm-cable-extension.svg', 'Push a single handle down or out one arm at a time. Training one side at a time exposes strength differences between your arms.'),
  ('reverse-grip-pushdown', '/exercises/triceps/reverse-grip-pushdown.svg', 'Push the bar down with an underhand grip, keeping your elbows at your sides. The grip shifts the emphasis toward the inner part of the triceps.'),
  ('assisted-triceps-dip', '/exercises/triceps/assisted-triceps-dip.svg', 'Kneel on the assist pad, lower yourself between the bars and push back up. A higher assistance setting makes it easier, so progress means less assistance.'),
  ('barbell-squat', '/exercises/legs/barbell-squat.svg', 'Rest the bar on your upper back, sit down and back until your thighs are at least parallel to the floor, then stand up. Keep your chest up and knees tracking over your toes.'),
  ('leg-press', '/exercises/legs/leg-press.svg', 'Sit in the machine and press the platform away until your legs are nearly straight, then lower it under control. Do not let your lower back lift off the seat.'),
  ('hack-squat', '/exercises/legs/hack-squat.svg', 'Stand on the platform with your back against the angled pad and squat down and up. The pad supports you so the quads can do most of the work.'),
  ('leg-extension', '/exercises/legs/leg-extension.svg', 'Sit with the pad on your lower shins and straighten your legs, pausing at the top. An isolation move for the front of the thigh.'),
  ('lying-leg-curl', '/exercises/legs/lying-leg-curl.svg', 'Lie face down with the pad above your heels and curl your feet toward your glutes. Lower slowly and do not let your hips lift.'),
  ('seated-leg-curl', '/exercises/legs/seated-leg-curl.svg', 'Sit with the pad on your lower legs and pull your heels back and down. A steady way to train the back of the thigh.'),
  ('romanian-deadlift', '/exercises/legs/romanian-deadlift.svg', 'With soft knees, push your hips back and slide the bar down your thighs until you feel a stretch behind your legs, then stand up. Keep your back flat.'),
  ('dumbbell-lunges', '/exercises/legs/dumbbell-lunges.svg', 'Hold a dumbbell in each hand, step forward and lower until both knees are bent about 90 degrees, then push back to standing. Alternate legs.'),
  ('bulgarian-split-squat', '/exercises/legs/bulgarian-split-squat.svg', 'Rest your rear foot on a bench and lower your back knee toward the floor on a single front leg. Hard on balance and strength, so start light.'),
  ('standing-calf-raise', '/exercises/legs/standing-calf-raise.svg', 'Stand with the balls of your feet on the platform and rise as high as you can, pause, then lower below the platform for a full stretch.'),
  ('seated-calf-raise', '/exercises/legs/seated-calf-raise.svg', 'Sit with the pad on your thighs and lift your heels as high as you can. The bent knee shifts the work to the deeper calf muscle.'),
  ('hip-thrust', '/exercises/legs/hip-thrust.svg', 'Rest your upper back on a bench with the bar across your hips and drive your hips up until your body forms a straight line. Squeeze your glutes at the top.')
) as v(slug, path, description)
where e.slug = v.slug and e.owner_id is null;

-- ───────────────────────────── custom exercises ─────────────────────────────
create unique index exercises_owner_name_idx on public.exercises (owner_id, lower(btrim(name))) where owner_id is not null;

-- Custom rows get a generated slug the user cannot choose (the slug column is not writable by users).
alter table public.exercises alter column slug set default ('my-' || replace(gen_random_uuid()::text, '-', ''));
create function public.exercises_before_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner_id is not null then
    perform pg_advisory_xact_lock(hashtext(new.owner_id::text));
    if (select count(*) from public.exercises where owner_id = new.owner_id) >= 30 then
      raise exception 'custom exercise limit reached' using errcode = '54000';
    end if;
    new.slug := 'my-' || replace(gen_random_uuid()::text, '-', '');
    new.illustration_path := null;
    new.is_active := true;
  end if;
  return new;
end $$;
create trigger exercises_before_insert before insert on public.exercises
  for each row execute function public.exercises_before_insert();
revoke all on function public.exercises_before_insert() from public, anon, authenticated;

create policy exercises_insert_own on public.exercises for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy exercises_update_own on public.exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy exercises_delete_own on public.exercises for delete to authenticated
  using (owner_id = (select auth.uid()));

grant insert (name, muscle_group, equipment, tracking_convention, description, owner_id) on public.exercises to authenticated;
grant update (name, description) on public.exercises to authenticated;
grant delete on public.exercises to authenticated;

-- A routine only REFERENCES an exercise. Deleting your own custom exercise removes it from your routines.
alter table public.workout_day_exercises drop constraint workout_day_exercises_exercise_id_fkey;
alter table public.workout_day_exercises
  add constraint workout_day_exercises_exercise_id_fkey foreign key (exercise_id)
  references public.exercises (id) on delete cascade;
