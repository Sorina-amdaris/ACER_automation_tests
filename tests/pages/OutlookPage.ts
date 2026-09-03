import { Page, Locator } from '@playwright/test';
import type { Page as Page1 } from '@playwright/test';

export class OutlookPage {
  readonly page1: Page1;
  
  // Navigation
  readonly newEmailButton: Locator;
  readonly calendarButton: Locator;
  readonly dayViewButton: Locator;



  constructor(page: Page1) {
    this.page1 = page;

    // Navigation
    this.newEmailButton = this.page1.getByRole('button', { name: 'New email' }); 
    this.calendarButton = this.page1.getByLabel('Calendar').nth(1);
    //Outlook's toolbar button label has changed between "Day" and "Day view" across rollouts
    this.dayViewButton = this.page1.getByRole('button', { name: /^Day( view)?$/i });

  }
}
