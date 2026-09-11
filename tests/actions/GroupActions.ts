import { Page, Locator } from '@playwright/test';
import { GroupPage } from '../pages/GroupPage';
import { test, expect } from '@playwright/test';
import { generateWorkGroupData, generateCode, generateSiteName, generateName, generateRandomDescription } from '../utils/testDataGenerator';
import manualData from '../../manual-test-data.json';

export type GroupType = 'WG' | 'TF' | 'BOR' | 'BOA' | 'AB';

export class GroupActions {
  readonly page: Page;
  readonly groupPage: GroupPage;

  constructor(page: Page) {
    this.page = page;
    this.groupPage = new GroupPage(page);
  }

  // Navigation methods
  async goto(url:string) {
    await this.page.goto(url, { timeout: 60000 });
    await this.page.waitForLoadState('load', { timeout: 60000 });
  }

  async loginwithUserWithout2FA(username: string, password: string) {
     await this.page.goto(manualData.url.extranetHub, { timeout: 60000 });
     await this.page.waitForLoadState('load', { timeout: 60000 });
  
  // Fill in username
  await this.page.getByPlaceholder('Email, phone, or Skype').fill(username);
  await this.page.getByRole('button', { name: 'Next' }).click();
  
  // Fill in password
  await this.page.getByPlaceholder('Password').fill(password);
  await this.page.getByRole('button', { name: 'Sign in' }).click();
  await expect(this.groupPage.loginYesButton).toBeVisible({ timeout: 10000 });
  await this.groupPage.loginYesButton.click();
  
  // Wait for navigation to complete after 2FA (5 minutes)
  await this.page.waitForURL('**/ExtranetHub*', { timeout: 300000 });
  
  // Wait for page to be loaded (SharePoint has continuous background activity, so don't wait for networkidle)
  await this.page.waitForLoadState('load');
  
  
  }

  async clickCreateGroup() {
    await this.groupPage.createGroupButton.click();
    await expect(this.groupPage.saveButton).toBeVisible();

  }

   async clickCreateUser() {
    await this.groupPage.createUserButton.click();
    await expect(this.groupPage.saveButton).toBeVisible();
  }

   async goToClickCreateTaskForce() {

    await this.groupPage.searchBoxAdministrationPage.fill(manualData.editWG);
    await this.groupPage.searchBoxAdministrationPage.press('Enter');
    await expect(this.page.getByText(manualData.editWG)).toBeVisible();
    await this.groupPage.addTaskForceButton.click();
   }

   async goToCertainGroup(name: string) {
    await this.groupPage.searchBoxAdministrationPage.fill(name);
    await this.groupPage.searchBoxAdministrationPage.press('Enter');
    await expect(this.page.getByText(name)).toBeVisible();
   }

  generateGroupRandomFormData() {
    return {
      description: generateRandomDescription(20, 50),//without special characters
      code: generateCode(40),
      siteName: generateSiteName(10)
    };
  }
   generateEventRandomData() {
    return {
      title: 'Event Auto ' + generateName(5, 15),
      description: generateRandomDescription(20, 50)//without special characters
    };
  }
  // Dynamic name generator shared by WG, TF and BOR creation flows
  generateGroupRandomName(groupType: GroupType) {
    return {
      name: `${groupType} Auto ` + generateName(5, 15)
    };
  }

  generateUserFirstNameRandomName() {
    return {
      name: "User " + generateName(5, 15)
    };  
  }

  generateUserLastNameRandomName() {
    return {
      name: generateName(5, 15)
    };  
  }
  // Shared by WG, TF and BOR name-only forms
  async fillGroupNameForm(data: {
    name: string;
  }) {
    await this.groupPage.nameField.fill(data.name);
  }

  // Form filling methods
  async fillGroupForm(data: {
    
    description: string;
    code: string;
    siteName: string;
  }) {
    await this.groupPage.descriptionField.fill(data.description);
    await this.groupPage.codeField.fill(data.code);
    await this.groupPage.siteNameField.fill(data.siteName);
  }
   async fillUserForm(data: {
    
    firstName: string;
    lastName: string;
    password: string;
  }) {
    await this.groupPage.firstNameField.fill(data.firstName);
    await this.groupPage.lastNameField.fill(data.lastName);
    await this.groupPage.passwordField.fill(data.password);
  }
  
     async fillEditUserForm(data: {
    
    firstName: string;
    lastName: string;
  }) {
    await this.groupPage.firstNameField.fill(data.firstName);
    await this.groupPage.lastNameField.fill(data.lastName);
  }
  async fillEventForm(data: {
    title: string;
    description: string;
  }) {
    await this.groupPage.titleEventField.fill(data.title);
    await this.groupPage.descriptionEventField.fill(data.description);
  }
 async fillEventFormWithRandomData() {
    const randomData = this.generateEventRandomData();
    await this.fillEventForm(randomData);
    return randomData; // Return for verification in tests
  } 

  async fillGroupFormWithRandomData() {
    const randomData = this.generateGroupRandomFormData();
    await this.fillGroupForm(randomData);
    return randomData; // Return for verification in tests
  } 

  async fillGroupNameFormWithRandomData(groupType: GroupType) {
    const randomName = this.generateGroupRandomName(groupType);
    await this.fillGroupNameForm(randomName);
    return randomName;
  }
  async fillUserFormWithRandomData() {
    const userFirstName = this.generateUserFirstNameRandomName();
    const userLastName = this.generateUserLastNameRandomName();
    await this.fillUserForm({ firstName: userFirstName.name, lastName: userLastName.name, password: 'defaultPassword123' });
    return { userFirstName, userLastName }; 
  }

   // Form filling methods
  async fillEditGroupForm(data: {
    name: string;
    description: string;
  }) {
    await this.groupPage.nameField.fill(data.name);
    await this.groupPage.descriptionField.fill(data.description);
  }

  async saveGroup() {
    await this.groupPage.saveButton.click();
  }

  async confirmCreation() {
    await this.groupPage.confirmButton.click();
  }

  // Verification methods
  verifySuccessMessage() {
    return this.groupPage.successMessage;
  }

  verifyGroupInList(name: string): Locator {
    return this.page.getByText(name);
  }

  // Validation methods create form
  async verifyRequiredFieldErrors() {
    await this.groupPage.saveButton.click();
    return {
      name: this.groupPage.nameRequiredError,
      description: this.groupPage.descriptionRequiredError,
      code: this.groupPage.codeRequiredError,
      siteName: this.groupPage.siteNameRequiredError
    };
  }

  // Validation methods create form
  async verifyEventRequiredFieldErrors() {
    return {
      eventTitle: this.groupPage.eventTittleRequiredError,
      eventCategory: this.groupPage.eventCategoryRequiredError,
      eventStartDate: this.groupPage.eventStartDateRequiredError,
      eventEndDate: this.groupPage.eventEndDateRequiredError,
      eventEntity: this.groupPage.eventEntityRequiredError
    };
  }

  // Validation methods edit form
  async verifyEditRequiredFieldErrors() {
     await this.groupPage.nameField.clear();
     await this.groupPage.descriptionField.clear();
     await this.groupPage.saveButton.click();
    return {
      name: this.groupPage.nameRequiredError,
      description: this.groupPage.descriptionRequiredError,
    };
  }

//validation for invalid data create form
  async verifyInvalidFieldErrors() {
    await this.groupPage.saveButton.click();
    return {
      name: this.groupPage.nameInvalidError,
      description: this.groupPage.descriptionInvalidError,
      code: this.groupPage.codeInvalidError,
      siteName: this.groupPage.siteNameInvalidError
    };
  }
  //validation for invalid data create user form
  async verifyUserCreateInvalidFieldErrors() {
    await this.groupPage.saveButton.click();
    return {
      firstName: this.groupPage.firstNameInvalidError,
      lastName: this.groupPage.lastNameInvalidError,
      password: this.groupPage.passwordInvalidError,
    };
  }

  //validation for invalid data edit form
  async verifyEditInvalidFieldErrors() {
    await this.groupPage.saveButton.click();
    return {
      name: this.groupPage.nameInvalidError,
      description: this.groupPage.descriptionInvalidError,
    };
  }

  async createWorkGroupWithoutRoles(data: {
    name: string;
    description: string;
    code: string;
    siteName: string;
  }) {
    await this.clickCreateGroup();
    await this.fillGroupForm(data);
    await this.saveGroup();
    await this.confirmCreation();
  }

  async scrollDown() {
    await this.page.mouse.wheel(0, 1000);
  }
 
  async insertInvalidDataInCreateGroupForm() {
    await this.groupPage.nameField.fill('$% string');
    await this.groupPage.descriptionField.fill('_?^^');
    await this.groupPage.codeField.fill('$# &');
    await this.groupPage.siteNameField.fill('test string');
  }

    async insertInvalidDataInEditGroupForm() {
    await this.groupPage.nameField.fill('$% string');
    await this.groupPage.descriptionField.fill('_?^^');
  }
   async insertInvalidDataInUserCreateForm() {
    await this.groupPage.firstNameField.fill('$% string');
    await this.groupPage.lastNameField.fill('_?^^');
    await this.groupPage.passwordField.fill('$# &');
  }
 
  async cancelForm() {
    await this.groupPage.cancelButton.click();
  }


  async removeRolesinEditForm(){
    await this.groupPage.removeChairButton.click();
    await this.groupPage.removeViceChairButton.click();
    await this.groupPage.removeButton.click();
  }

  async selectPerson(
  comboBox: Locator,
  searchword: string,
  optionName: string
) {
  await comboBox.fill(searchword);

  const option = this.page.getByRole('option', {
    name: optionName,
  });

  await expect(option).toBeVisible({ timeout: 10000 });
  await option.click();
  await expect(option).toBeHidden();
}

async selectRoleInAddMemberForm(role: string) {
    await this.groupPage.roleFieldAddMemberForm.click();
    await this.groupPage.optionRoleToSelectInAddMembersForm(role).click();
    await this.groupPage.addMemberSaveButton.click();
    await expect(this.verifySuccessMessage()).toBeVisible({ timeout: 5000 });
 
}

 // Validation methods create user form
  async verifyUserCreationRequiredFieldErrors() {
    await this.groupPage.saveButton.click();
    return {
      firstName: this.groupPage.firstNameRequiredError,
      lastName: this.groupPage.lastNameRequiredError,
      password: this.groupPage.passwordRequiredError,
    };
  }
  //generate dynamic date for event creation //for now its current date 
  async generateDynamicEventDates() {
  const now = new Date();
  const startDate = new Date(now);

  startDate.setDate(now.getDate() + 0 );// Set start date to today
  const endDate = new Date(now);
  endDate.setDate(now.getDate() + 0); // Set end date to today
  return {
    startDate,
    endDate,
  };
  }
  
   async generateDynamicEventHours() {
    const now = new Date();
    const start = new Date(now);
    start.setHours(now.getHours() + 1); // Set start time to 1 hour from now
    const end = new Date(now);
    end.setHours(now.getHours() + 2); // Set end time to 2 hours from now
        return {
          start,
          end,
        };
      }

    //generate dynamic date for event creation //for now its current date 
  async generateInvalidDynamicEventDates() {
  const now = new Date();
  const startDate = new Date(now);

  startDate.setDate(now.getDate() + 0 );// Set start date to today
  const endDate = new Date(now);
  endDate.setDate(now.getDate() - 1); // Set end date to yesterday
  return {
    startDate,
    endDate,
  };
  }    
  
  async selectEventMember(
  comboBox: Locator,
  searchword: string,
  optionName: string
) {
  await comboBox.click();
  await comboBox.fill(searchword);

  const option = this.page.getByRole('option', {
    name: optionName,
  });

  await expect(option).toBeVisible({ timeout: 10000 });
  await option.click();
  await expect(option).toBeHidden();
}

  //entityField is a combobox: typing alone doesn't register a selection, an option must be clicked
  async selectEventEntity(entityTitle: string) {
    await this.groupPage.entityField.click();
    await this.groupPage.entityField.fill(entityTitle);
    
    const option = this.page.getByRole('option', { name: entityTitle });

    await expect(option).toBeVisible({ timeout: 10000 });
    
    await option.click();
    await expect(option).toBeHidden();
  }
}