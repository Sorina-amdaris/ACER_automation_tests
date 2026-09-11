import { test, expect, BrowserContext } from '@playwright/test';
import { GroupPage } from '../pages/GroupPage';
import {OutlookPage} from '../pages/OutlookPage';  
import { GroupActions } from '../actions/GroupActions';
import manualData from '../../manual-test-data.json';
import { FileSaver } from '../utils/fileSaver';

//RUN: npx playwright test tests/ui-functional/create-work-group-without-roles.spec.ts --headed  
//npm run test:ui-functional:smoke
//npx playwright show-report 

// This test logs in explicitly as secretariat, so start with a clean, unauthenticated
// context instead of the shared .auth/user.json (config default), otherwise SSO
test.use({ storageState: { cookies: [], origins: [] } });

// Shared across tests in this file: seeded with a fallback so the flow still works while the
// data so later test() blocks in this file (edit/publish/cancel/delete) reference the same event.
let eventRandomData: { title: string; description: string } //= { title: 'Event Auto 3lDQAevF', description: 'Event Auto 3lDQAevF' };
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


test.describe('Create all day event', () => {
  
  let groupPage: GroupPage;
  let groupActions: GroupActions;
  let outlookPage: OutlookPage;
  
  test.beforeEach(async ({ page }) => {
    groupPage = new GroupPage(page);
    groupActions = new GroupActions(page);
    outlookPage = new OutlookPage(page);
  });

  // test.afterEach(async ({ context }) => {
  //   await context.close();
  // });
  //Secretary creates the event, edits it, publishes it, edits it again, cancels it and deletes it. The event is checked in the calendar after each step to verify the changes are reflected in the calendar.
  test('Create_All_Day_Event', { tag: '@smoke' }, async ({ page, context }) => {
    //need to be checked on development if the start date same for all day long shows error, it seems to be a bug
    test.setTimeout(10 * 60 * 1000); // 10 minutes
    await groupActions.loginwithUserWithout2FA(manualData.user_non2FA.username_secretariat, manualData.user_non2FA.password);
  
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
    //switch for all day event
    await groupPage.allDayEventSwitch.click();

   console.log('Created event with data for all day:', eventRandomData, ' on dates:', startDate, ' to ', endDate);
   
   
    //select entity and guest attendees
    await groupActions.selectEventEntity(manualData.eventEntity.title); //need to prepare test data to have all the roles there
    await page.waitForTimeout(10000);
    await groupPage.guestAttendeesField.fill('sorina.cristian@insight.com');
    //select member
    await groupActions.selectEventMember(
      groupPage.comboboxAddMemberEvent,
      manualData.searchWord.eventMember,
      manualData.selectRoleOption.eventMember
    );
    //save as draft
    await groupPage.eventMenuButton.click();
    await expect(groupPage.eventMenuButton).toBeVisible();
   await groupPage.publishButton.click();
   //confirmation agenda popup shall be displayed
   await expect(groupPage.confirmationAgendaHeading).toBeVisible();
   await groupPage.publishConfirmationButton.click();
   await page.waitForTimeout(100000);
   console.log('Published draft event with data:', eventRandomData);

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
