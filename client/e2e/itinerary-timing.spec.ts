import { devices, expect, test } from '@playwright/test';
import { dismissSystemNotices } from './helpers';

for (const mobile of [false, true]) {
  test.describe(mobile ? 'Mobile itinerary timing' : 'Desktop itinerary timing', () => {
    if (mobile)
      test.use({ viewport: devices['Pixel 7'].viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    test('a blank stay uses the next fixed start and can be restored after a manual override', async ({ page }) => {
      const created = await page.request.post('/api/trips', {
        data: { title: 'Automatic stays', start_date: '2099-06-01', end_date: '2099-06-01' },
      });
      expect(created.ok()).toBeTruthy();
      const { trip } = await created.json();
      const root = `/api/trips/${trip.id}`;
      const { days } = await (await page.request.get(`${root}/days`)).json();
      const day = `${root}/days/${days[0].id}`;
      const visits: number[] = [];
      for (const name of ['Museum', 'Café', 'Lunch']) {
        const { place } = await (
          await page.request.post(`${root}/places`, { data: { name, lat: 22.28 + visits.length / 100, lng: 114.15 } })
        ).json();
        const { assignment } = await (
          await page.request.post(`${day}/assignments`, { data: { place_id: place.id } })
        ).json();
        visits.push(assignment.id);
      }
      expect(
        (
          await page.request.put(`${root}/assignments/${visits[2]}/time`, {
            data: { place_time: '12:00', end_time: null },
          })
        ).ok()
      ).toBeTruthy();
      expect((await page.request.put(`${day}/transport`, { data: { transport_mode: 'walking' } })).ok()).toBeTruthy();
      expect(
        (
          await page.request.put(`${day}/timing`, {
            data: {
              enabled: true,
              start: '09:00',
              travel: visits.slice(1).map((id, i) => ({
                from: `assignment:${visits[i]}`,
                to: `assignment:${id}`,
                mode: 'walking',
                minutes: 15,
              })),
            },
          })
        ).ok()
      ).toBeTruthy();
      await page.goto(`/trips/${trip.id}`);
      await dismissSystemNotices(page);
      if (mobile) await page.getByRole('button', { name: 'Plan', exact: true }).first().click();
      const range = (i: number) => page.getByTestId(`visit-timing-${visits[i]}`);
      await expect(range(0)).toHaveText('09:00–10:00');
      await expect(range(1)).toHaveText('10:15–11:45');
      await expect(range(2)).toHaveText('12:00–13:00');

      const editCafe = async () => {
        if (mobile) {
          const edit = page.getByRole('button', { name: 'Edit', exact: true });
          await page
            .getByRole('button', { name: /^Café/ })
            .filter({ has: edit })
            .getByRole('button', { name: 'Edit', exact: true })
            .click();
        } else {
          await page.getByText('Café', { exact: true }).first().click({ button: 'right' });
          await page.getByRole('menu').getByText('Edit', { exact: true }).click();
        }
      };
      const auto = page.getByRole('button', { name: 'Auto', exact: true });
      const save = async (minutes: number | null) => {
        const written = page.waitForResponse(
          (response) =>
            response.url().endsWith(`/assignments/${visits[1]}/stay`) && response.request().method() === 'PUT'
        );
        await page
          .getByRole('button', { name: mobile ? 'Save' : 'Update', exact: true })
          .last()
          .click();
        const response = await written;
        expect(response.ok()).toBeTruthy();
        expect(response.request().postDataJSON()).toMatchObject({ stay_minutes: minutes });
        await expect(auto).toBeHidden();
      };
      await editCafe();
      await expect(auto).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByText('Leave at 11:45 · 15 min to Lunch')).toBeVisible();
      await page.getByRole('button', { name: '1 h', exact: true }).click();
      await save(60);
      await expect(range(1)).toHaveText('10:15–11:15');
      await editCafe();
      await auto.click();
      await save(null);
      await expect(range(1)).toHaveText('10:15–11:45');
      await page.reload();
      if (mobile) await page.getByRole('button', { name: 'Plan', exact: true }).first().click();
      await expect(range(1)).toHaveText('10:15–11:45');
    });

    test('edit-form duration preserves upstream editing and recalculates later visits', async ({ page }) => {
      await page.goto('/dashboard');
      await dismissSystemNotices(page);
      const created = await page.request.post('/api/trips', {
        data: { title: `Option A ${Date.now()}`, start_date: '2099-06-01', end_date: '2099-06-01' },
      });
      expect(created.ok()).toBeTruthy();
      const { trip } = await created.json();
      const root = `/api/trips/${trip.id}`;
      const { days } = await (await page.request.get(`${root}/days`)).json();
      const visits: number[] = [];
      for (const [name, lat] of [
        ['First stop', 22.28],
        ['Second stop', 22.29],
      ] as const) {
        const { place } = await (
          await page.request.post(`${root}/places`, { data: { name, lat, lng: 114.15 } })
        ).json();
        const { assignment } = await (
          await page.request.post(`${root}/days/${days[0].id}/assignments`, { data: { place_id: place.id } })
        ).json();
        visits.push(assignment.id);
        expect(
          (await page.request.put(`${root}/assignments/${assignment.id}/stay`, { data: { stay_minutes: 30 } })).ok()
        ).toBeTruthy();
      }
      await page.request.put(`${root}/days/${days[0].id}/transport`, { data: { transport_mode: 'walking' } });
      await page.request.put(`${root}/days/${days[0].id}/timing`, {
        data: {
          enabled: true,
          start: '09:00',
          travel: [{ from: `assignment:${visits[0]}`, to: `assignment:${visits[1]}`, mode: 'walking', minutes: 20 }],
        },
      });
      await page.goto(`/trips/${trip.id}`);
      if (mobile) await page.getByRole('button', { name: 'Plan', exact: true }).first().click();
      const first = page.getByTestId(`visit-timing-${visits[0]}`);
      const second = page.getByTestId(`visit-timing-${visits[1]}`);
      await expect(first.getByText('09:00–09:30')).toBeVisible();
      const automatic = page.getByRole('switch', { name: 'Automatic timing', exact: true });
      await expect(automatic).toHaveAttribute('aria-checked', 'true');
      await automatic.click();
      await expect(automatic).toHaveAttribute('aria-checked', 'false');
      await expect(page.getByRole('button', { name: /Day start time/ })).toHaveCount(0);
      await expect(automatic).toBeEnabled();
      await page.reload();
      if (mobile) await page.getByRole('button', { name: 'Plan', exact: true }).first().click();
      await expect(automatic).toHaveAttribute('aria-checked', 'false');
      await automatic.click();
      await expect(first.getByText('09:00–09:30')).toBeVisible();
      const editDayStart = async (value: string, save: boolean) => {
        await expect(
          page.getByText('Arrival and departure follow stay and travel times.', { exact: true })
        ).toHaveCount(0);
        await page.getByRole('button', { name: /Day start time/ }).click();
        await expect(
          page.getByText('Arrival and departure follow stay and travel times.', { exact: true })
        ).toBeVisible();
        const input = page.getByRole('textbox', { name: 'Day start time', exact: true });
        await input.fill(value);
        await input.press('Tab');
        await page.getByRole('button', { name: save ? 'Save' : 'Cancel', exact: true }).click();
      };
      await editDayStart('08:00', false);
      await expect(first.getByText('09:00–09:30')).toBeVisible();
      await editDayStart('08:00', true);
      await expect(first.getByText('08:00–08:30')).toBeVisible();
      await expect(second.getByText('08:50–09:20')).toBeVisible();
      await editDayStart('09:00', true);

      const edit = async () => {
        if (mobile) {
          await page
            .getByRole('button', { name: /^First stop/ })
            .filter({ has: page.getByRole('button', { name: 'Edit', exact: true }) })
            .getByRole('button', { name: 'Edit', exact: true })
            .click();
        } else {
          await page.getByText('First stop', { exact: true }).first().click({ button: 'right' });
          await page.getByRole('menu').getByText('Edit', { exact: true }).click();
        }
      };
      await expect(second.getByText('09:50–10:20')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Set fixed times', exact: true })).toHaveCount(0);
      await edit();
      await page.getByRole('button', { name: '1 h', exact: true }).click();
      await page.getByRole('button', { name: 'Cancel', exact: true }).last().click();
      await expect(first.getByText('09:00–09:30')).toBeVisible();
      await edit();
      await page.getByRole('button', { name: '1 h', exact: true }).click();
      await page
        .getByRole('button', { name: mobile ? 'Save' : 'Update', exact: true })
        .last()
        .click();
      await expect(first.getByText('09:00–10:00')).toBeVisible();
      await expect(second.getByText('10:20–10:50')).toBeVisible();
      await page.reload();
      if (mobile) await page.getByRole('button', { name: 'Plan', exact: true }).first().click();
      await expect(first.getByText('09:00–10:00')).toBeVisible();
      const start = () =>
        mobile ? page.getByPlaceholder('00:00').nth(0) : page.getByRole('textbox', { name: 'Start', exact: true });
      const end = () =>
        mobile ? page.getByPlaceholder('00:00').nth(1) : page.getByRole('textbox', { name: 'End', exact: true });
      const save = async () => {
        const response = page.waitForResponse(
          (response) =>
            response.url().endsWith(`/assignments/${visits[0]}/time`) && response.request().method() === 'PUT'
        );
        await page.getByRole('button', { name: mobile ? 'Save' : 'Update', exact: true }).click();
        expect((await response).ok()).toBeTruthy();
      };
      await edit();
      await start().fill('11:00');
      await start().press('Tab');
      await save();
      await expect(first.getByText('11:00–12:00')).toBeVisible();
      await expect(first.getByText(/Fixed start/)).toHaveCount(0);
      await expect(second.getByText('12:20–12:50')).toBeVisible();
      await edit();
      await expect(start()).toHaveValue('11:00');
      await start().fill('');
      await end().fill('09:30');
      await expect(page.getByRole('slider')).toHaveAccessibleDescription(
        'Setting End determines the stay. Leave End empty to edit the duration.'
      );
      await end().press('Tab');
      await save();
      await expect(first.getByText('09:00–09:30')).toBeVisible();
      await expect(first.getByRole('button', { name: /Time at this stop/ })).toHaveCount(0);
      await expect(first.getByText(/Fixed end/)).toHaveCount(0);
      await edit();
      await expect(page.getByRole('slider')).toBeDisabled();
      await end().fill('');
      await expect(page.getByRole('slider')).toBeEnabled();
      await expect(end()).toHaveValue('');
      await end().press('Tab');
      await expect(end()).toHaveValue('');
      await save();
      await expect(first.getByText('09:00–10:00')).toBeVisible();
      await expect(second.getByText('10:20–10:50')).toBeVisible();
      await expect(first.getByText(/Fixed end/)).toHaveCount(0);
      await page.screenshot({ path: `/tmp/trek-option-a-${mobile ? 'mobile' : 'desktop'}.png`, fullPage: true });
    });
  });
}
