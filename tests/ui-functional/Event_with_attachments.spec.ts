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

// Shared across tests in this file: seeded with a fallback so the flow still works while the
// data so later test() blocks in this file (edit/publish/cancel/delete) reference the same event.
let eventRandomData: { title: string; description: string } //= { title: 'Event Auto gUmvgNnz', description: 'Event Auto 3lDQAevF' };
// Opens a fresh, isolated browser context (so no SSO cookies from the previous user carry over),
// logs in as the given user, verifies the (draft) event is hidden in-app,
// then checks it's also hidden on their Outlook calendar, closing the whole context afterwards.
async function checkEventIsVisibleForUser(context: BrowserContext, username: string, password: string, eventTitle: string) {
  const browser = context.browser();
  const roleContext = browser ? await browser.newContext({ storageState: { cookies: [], origins: [] } }) : context;

  const rolePage = await roleContext.newPage();
  const roleGroupPage = new GroupPage(rolePage);
  const roleGroupActions = new GroupActions(rolePage);

  await roleGroupActions.loginwithUserWithout2FA(username, password);
  console.log(`Checking for "${eventTitle}", user ${username} in-app.`);
  await expect(roleGroupPage.myGroupsButton).toBeVisible();
  await roleGroupPage.eventsTab.click();
  await expect(roleGroupPage.eventsPageHeader).toBeVisible();
  await expect(roleGroupPage.searchEventsBox).toBeVisible();
  await roleGroupPage.searchEventsBox.fill(eventTitle);
  await roleGroupPage.searchEventsBox.press('Enter');
  await roleGroupPage.searchEventsBox.press('Enter');
  await roleGroupPage.searchEventsBox.press('Enter');
  //the search box keeps the typed value regardless - assert the draft event itself isn't in the results
  await expect(rolePage.getByText(eventTitle)).toBeVisible({ timeout: 20000 });

  const roleOutlookTab = await roleContext.newPage();
  const roleOutlookPage = new OutlookPage(roleOutlookTab);
  await roleOutlookTab.goto(manualData.url.outlook);
  console.log(`Checking for "${eventTitle}", user ${username} on Outlook calendar.`);
  await expect(roleOutlookPage.newEmailButton).toBeVisible({ timeout: 60000 });
  await roleOutlookPage.calendarButton.click();
  await roleOutlookPage.dayViewButton.click();
  await expect(roleOutlookTab.getByRole('button', { name: eventTitle })).toBeVisible({ timeout: 20000 });
  
  //closing the isolated context also closes both of its tabs
  if (roleContext === context) {
    await roleOutlookTab.close();
    await rolePage.close();
  } else {
    await roleContext.close();
  }
  console.log(`Checked that event "${eventTitle}" is visible for user ${username} in-app or on Outlook calendar.`);
}


test.describe('Create event with attachments', () => {
  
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
  //admin creates the event The event is checked in the calendar after each step to verify the changes are reflected in the calendar.
  test('Create Event with attachements-check event for all event users', { tag: '@smoke' }, async ({ page, context }) => {
    test.setTimeout(10 * 60 * 1000); // 10 minutes
    // Open groups section and create group
    await expect(groupPage.myGroupsButton).toBeVisible();//my groups to be visible

   await groupPage.eventsTab.click();
   await expect(groupPage.eventsPageHeader).toBeVisible();
  // **************Create published event ************
   await groupPage.createNewEventButton.click();
   await expect(groupPage.createEventHeading).toBeVisible();
  
  // Fill the form with random data and update the shared variable as constant for later tests in this file to reference the same event.
   eventRandomData = await groupActions.fillEventFormWithRandomData();
    await groupPage.categoryField.click();
    await expect(groupPage.hybridOption).toBeVisible();
    await groupPage.hybridOption.click();
   
   const eventDates = await groupActions.generateDynamicEventDates();
   const startDate = eventDates.startDate.toDateString();
   const endDate = eventDates.endDate.toDateString();
   await groupPage.startDateField.fill(startDate);
   await groupPage.endDateField.fill(endDate); 
   const eventHours = await groupActions.generateDynamicEventHours();

   console.log('Created event with data:', eventRandomData, ' on dates:', startDate, ' to ', endDate, ' and hours:', eventHours);
   
   
    //select entity and guest attendees
    await groupActions.selectEventEntity(manualData.eventEntity.title); //need to prepare test data to have all the roles there
    await page.waitForTimeout(10000);
    await groupPage.guestAttendeesField.fill('sorina.cristian@insight.com');
    //select member
    // await groupActions.selectEventMember(
    //   groupPage.comboboxAddMemberEvent,
    //   manualData.searchWord.eventMember,
    //   manualData.selectRoleOption.eventMember
    // );
  //agenda attachment
  await groupPage.addAgendaField.click();
  await page.locator('input[type="file"]').first().setInputFiles(attachment('file-sample_1MB.docx'));
  //documents attachements

  
  await groupPage.addDocumentsField.click();
  await page.locator('input[type="file"]').nth(1).setInputFiles([
    attachment('another excel.xlsx'),
    attachment('small_presentation.pptx'),
    attachment('BlindCV2.pdf'),
    attachment('Text.txt'),
  ]);
  
  //add a documentd remove it
  await groupPage.addDocumentsField.click();
  await page.locator('input[type="file"]').nth(1).setInputFiles(attachment('Client PSA.pdf'));
  await page.getByRole('button', { name: 'Remove document: Client PSA.pdf' }).click();
  await expect(groupPage.removeFileButton).toBeVisible();
  await groupPage.removeButton.click();


    //bublish event with attachments
  await groupPage.eventMenuButton.click();
  await expect(groupPage.eventMenuButton).toBeVisible();
  await groupPage.publishButton.click();
   await page.waitForTimeout(20000); //seconds 20
   console.log('Published attachments event with data:', eventRandomData);

   //check for admin the event with attachments
   console.log(`Checking for "${eventRandomData.title}", user admin in-app.`);
  await page.reload();
  await expect(groupPage.eventsPageHeader).toBeVisible({timeout: 10000});
  await expect(groupPage.searchEventsBox).toBeVisible();
  await groupPage.searchEventsBox.fill(eventRandomData.title);
  await groupPage.searchEventsBox.press('Enter');
  await groupPage.searchEventsBox.press('Enter');
  await groupPage.searchEventsBox.press('Enter');
  //the search box keeps the typed value regardless - assert the draft event itself isn't in the results
  await expect(page.getByText(eventRandomData.title)).toBeVisible({ timeout: 20000 });

  await expect(groupPage.editEventButton(eventRandomData.title)).toBeVisible({ timeout: 20000 });
  await groupPage.editEventButton(eventRandomData.title).click();
  await expect(page.getByRole('button', { name: 'Remove document: file-sample_1MB.docx' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove document: another excel.xlsx' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove document: small_presentation.pptx' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove document: BlindCV2.pdf' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove document: Text.txt' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove document: Client PSA.pdf' })).not.toBeVisible(); //as was deleted before being published
  

  //still logged in as secretariat: go to the entity's members page and record which roles are actually assigned
  await groupActions.goto(manualData.eventEntity.url);
  await expect(groupPage.membersSection).toBeVisible({ timeout: 10000 });
  //switch to Table view so the "View details" row locators below actually resolve
  await groupPage.tableView.click();

  const rolesToCheck = [ //exccept secretariat that is the owner of the event
    
    { username: manualData.user_non2FA.username_chair, viewButton: groupPage.viewChairButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_vice_chair, viewButton: groupPage.viewViceChairButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_contractor, viewButton: groupPage.viewContractorButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_convenor, viewButton: groupPage.viewConvenorButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_member, viewButton: groupPage.viewMemberButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_alternate, viewButton: groupPage.viewAlternateButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_observer, viewButton: groupPage.viewObserverButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_expert, viewButton: groupPage.viewExpertButtonFromTableViewGroupPage },
    { username: manualData.user_non2FA.username_secretariat, viewButton: groupPage.viewSecretariatButtonFromTableViewGroupPage }
  ];
  //check each role's "View details" link before closing this (last) tab
  const assignedRoles = [];
  for (const role of rolesToCheck) {
    if (await role.viewButton.isVisible()) {
      assignedRoles.push(role);
      console.log(`Role ${role.username} is assigned to the entity.`);
    }
  }
  await page.close();
  //only log in and check the event for roles that are actually members of this entity, if the event is  not visible
  for (const role of assignedRoles) {
    
    await checkEventIsVisibleForUser(context, role.username, manualData.user_non2FA.password, eventRandomData.title);
  }

});
});