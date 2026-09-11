import { test, expect, BrowserContext } from '@playwright/test';
import { GroupPage } from '../pages/GroupPage';
import {OutlookPage} from '../pages/OutlookPage';  
import { GroupActions } from '../actions/GroupActions';
import manualData from '../../manual-test-data.json';
import { FileSaver } from '../utils/fileSaver';
import * as os from 'os';
import * as path from 'path';

// Absolute path so setInputFiles() finds the files regardless of the process's cwd,
// which also means the real OS "Open" dialog never has to be opened/navigated manually.
const ATTACHMENTS_DIR = path.join(os.homedir(), 'Documents', 'Docs to Upload for Testing');
const attachment = (fileName: string) => path.join(ATTACHMENTS_DIR, fileName);

//RUN: npx playwright test tests/ui-functional/create-work-group-without-roles.spec.ts --headed  
//npm run test:ui-functional:smoke
//npx playwright show-report 

// This test logs in explicitly as secretariat, so start with a clean, unauthenticated
// context instead of the shared .auth/user.json (config default), otherwise SSO
// Use the authenticated state
test.use({ storageState: '.auth/user.json' });
let eventRandomData: { title: string; description: string };

test.describe('Event Negative Testing', () => {
  
  let groupPage: GroupPage;
  let groupActions: GroupActions;
  let outlookPage: OutlookPage;
  
  test.beforeEach(async ({ page }) => {
    groupPage = new GroupPage(page);
    groupActions = new GroupActions(page);
    outlookPage = new OutlookPage(page);
    await groupActions.goto(manualData.url.myGroups);
  });

  // test.afterEach(async ({ context }) => {
  //   await context.close();
  // });

  test('Check Event required fields', { tag: '@smoke' }, async ({ page, context }) => {
    test.setTimeout(10 * 60 * 1000); // 10 minutes
    // Open groups section and create group
    await expect(groupPage.myGroupsButton).toBeVisible();//my groups to be visible

   await groupPage.eventsTab.click();
   await expect(groupPage.eventsPageHeader).toBeVisible();
  // **************Open event form************
   await groupPage.createNewEventButton.click();
   await expect(groupPage.createEventHeading).toBeVisible();
  
   await groupPage.startDateField.clear();
   await groupPage.endDateField.clear(); 

        //bublish event with attachments
  await groupPage.eventMenuButton.click();
  await expect(groupPage.eventMenuButton).toBeVisible();
  
     // Test validation - try to save without filling required fields
    const errors = await groupActions.verifyEventRequiredFieldErrors();
    await expect(errors.eventTitle).toBeVisible();
    await expect(errors.eventCategory).toBeVisible();
    await expect(errors.eventStartDate).toBeVisible();
    await expect(errors.eventEndDate).toBeVisible();
    await expect(errors.eventEntity).toBeVisible(); 

    //click cancel button to close the form
  await groupActions.cancelForm();

});

 test('Check Event invalid data', { tag: '@smoke' }, async ({ page, context }) => {
    test.setTimeout(10 * 60 * 1000); // 10 minutes
    // Open groups section and create group
    await expect(groupPage.myGroupsButton).toBeVisible();//my groups to be visible

   await groupPage.eventsTab.click();
   await expect(groupPage.eventsPageHeader).toBeVisible();
  // **************Open event form************
   await groupPage.createNewEventButton.click();
   await expect(groupPage.createEventHeading).toBeVisible();
  
   // Fill the form with random data and update the shared variable as constant for later tests in this file to reference the same event.
    eventRandomData = await groupActions.fillEventFormWithRandomData();
    await groupPage.categoryField.click();
    await expect(groupPage.hybridOption).toBeVisible();
    await groupPage.hybridOption.click();

   const eventDates = await groupActions.generateInvalidDynamicEventDates();
   const startDate = eventDates.startDate.toDateString();
   const endDate = eventDates.endDate.toDateString();
   await groupPage.startDateField.fill(startDate);
   await groupPage.endDateField.fill(endDate); 
    
    //select entity and guest attendees
   await groupActions.selectEventEntity(manualData.eventEntity.title); //need to prepare test data to have all the roles there
   await groupPage.guestAttendeesField.fill('sor');

   await expect(groupPage.guestAttendeesInvalidError).toBeVisible();
   await groupPage.guestAttendeesField.clear();
   await expect(groupPage.guestAttendeesInvalidError).not.toBeVisible();


        //bublish event with attachments
  await groupPage.eventMenuButton.click();
  await expect(groupPage.eventMenuButton).toBeVisible();
  await groupPage.publishButton.click();
  //confirmation agenda popup shall be displayed
   await expect(groupPage.confirmationAgendaHeading).toBeVisible();
   await groupPage.publishConfirmationButton.click();

  await expect(groupPage.invalidDateError).toBeVisible();
    //click cancel button to close the form
  await groupActions.cancelForm();

});
test('Check validation for UnSupported documents format', { tag: '@smoke' }, async ({ page, context }) => {
    test.setTimeout(10 * 60 * 1000); // 10 minutes
    // Open groups section and create group
    await expect(groupPage.myGroupsButton).toBeVisible();//my groups to be visible

   await groupPage.eventsTab.click();
   await expect(groupPage.eventsPageHeader).toBeVisible();
  // **************Create published event ************
   await groupPage.createNewEventButton.click();
   await expect(groupPage.createEventHeading).toBeVisible();
  
     //select entity and guest attendees
   await groupActions.selectEventEntity(manualData.eventEntity.title); //need to prepare test data to have all the roles there
   await page.waitForTimeout(5000); // wait for 1 second to ensure the entity selection is processed
  //agenda attachment
  await groupPage.addAgendaField.click();
  await page.locator('input[type="file"]').first().setInputFiles(attachment('RW Hard Delete.postman_collection.json'));
  //documents attachements
 await expect(groupPage.eventUnsupportedfileError).toBeVisible();
 await page.locator('button').filter({has: page.locator('[data-icon-name="Clear"]')}).click(); //remove the error message
  
  await groupPage.addDocumentsField.click();
  await page.locator('input[type="file"]').nth(1).setInputFiles([
    attachment('Designer.png'),
    attachment('sample_audio.mp2'),
    attachment('sample_event.xml'),
    attachment('sample_video.mp4'),
  ]);

  await expect(groupPage.eventUnsupportedfileError).toBeVisible();
  await groupActions.cancelForm();
});
});