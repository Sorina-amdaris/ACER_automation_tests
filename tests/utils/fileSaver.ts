import * as fs from 'fs';
import * as path from 'path';

interface SiteData {
  timestamp: string;
  siteName: string;
  url: string;
}

export class FileSaver {
  private static dataDir = path.join(process.cwd(), 'test-data');
  
  /**
   * Save site information to a file with timestamp
   * @param siteName - The name of the site
   * @param fileName - Optional custom file name (default: 'created-sites.json')
   */
  static async saveSiteData(siteName: string, fileName: string = 'created-sites.json'): Promise<void> {
    // Create directory if it doesn't exist
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    const filePath = path.join(this.dataDir, fileName);
    const timestamp = new Date().toISOString();
    const url = `https://euacerdev.sharepoint.com/sites/${siteName}`;

    const newEntry: SiteData = {
      timestamp,
      siteName,
      url
    };

    let existingData: SiteData[] = [];

    // Read existing data if file exists
    if (fs.existsSync(filePath)) {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      try {
        existingData = JSON.parse(fileContent);
      } catch (error) {
        console.warn('Could not parse existing file, starting fresh');
        existingData = [];
      }
    }

    // Append new entry
    existingData.push(newEntry);

    // Write back to file
    fs.writeFileSync(filePath, JSON.stringify(existingData, null, 2));
    
    console.log(`Site saved to ${filePath}`);
    console.log(`Timestamp: ${timestamp}`);
    console.log(`URL: ${url}`);
  }

  static getLastUrl(fileName: string): string {
    const filePath = path.join(this.dataDir, fileName);
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const data: SiteData[] = JSON.parse(fileContent);
    return data[data.length - 1].url;
  }

  /**
   * Save event title/description so later tests in the same file (or a fresh worker/retry) can
   * still find the event that a previous test created, instead of relying only on in-memory state.
   */
  static saveEventData(title: string, description: string, fileName: string = 'created-events.json'): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    const filePath = path.join(this.dataDir, fileName);
    const newEntry = { timestamp: new Date().toISOString(), title, description };

    let existingData: { timestamp: string; title: string; description: string }[] = [];
    if (fs.existsSync(filePath)) {
      try {
        existingData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      } catch (error) {
        console.warn('Could not parse existing file, starting fresh');
        existingData = [];
      }
    }

    existingData.push(newEntry);
    fs.writeFileSync(filePath, JSON.stringify(existingData, null, 2));
  }

  static getLastEvent(fileName: string = 'created-events.json'): { title: string; description: string } {
    const filePath = path.join(this.dataDir, fileName);
    const data: { title: string; description: string }[] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const last = data[data.length - 1];
    return { title: last.title, description: last.description };
  }
}
