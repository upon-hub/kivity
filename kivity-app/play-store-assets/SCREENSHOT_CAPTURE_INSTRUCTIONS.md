# Kivity - Screenshot Capture Instructions
**Quick Guide for Creating Google Play Store Screenshots**
**Version:** 1.10.9

---

## 🎯 Quick Overview

You need to capture **minimum 2 screenshots** (recommend 8) at **1080 x 1920 pixels** resolution.

**Best Method:** Use Chrome DevTools on your computer to simulate a phone and capture screenshots.

---

## 📱 Method 1: Chrome DevTools (Recommended - Easiest)

### Step 1: Prepare the Web App

1. **Open Chrome Browser**
2. **Navigate to:** https://kivity-anz.web.app
3. **Login or Create Test Account:**
   - Email: `test@kivity.app` (or create new)
   - Password: [your choice]

### Step 2: Set Up Mobile View

1. **Open Chrome DevTools:**
   - Press `F12` (Windows) or `Cmd+Option+I` (Mac)
   - OR Right-click → "Inspect"

2. **Toggle Device Toolbar:**
   - Press `Ctrl+Shift+M` (Windows) or `Cmd+Shift+M` (Mac)
   - OR Click the device icon in DevTools toolbar

3. **Select Device:**
   - Top dropdown: Select **"Pixel 5"** or **"Galaxy S20"**
   - OR Select **"Responsive"** and manually set:
     - Width: `360px`
     - Height: `740px` or `800px`
   - Zoom: Set to 100%

4. **Orientation:**
   - Set to **Portrait** (vertical)

### Step 3: Create Sample Data

You'll need realistic test data for screenshots. Here's what to create:

#### A. Create Child Profiles (3 children)

1. **Navigate to Children page** (hamburger menu → Children)

2. **Child #1:**
   - Name: Emma Johnson
   - Age: 8
   - Gender: Female
   - School: Lincoln Elementary
   - Grade: 3
   - Interests: Soccer, Piano, Art
   - Color: Pink (#E91E63) or Red

3. **Child #2:**
   - Name: Noah Johnson
   - Age: 11
   - Gender: Male
   - School: Lincoln Elementary
   - Grade: 6
   - Interests: Basketball, Robotics
   - Color: Blue (#2196F3)

4. **Child #3:**
   - Name: Olivia Johnson
   - Age: 5
   - Gender: Female
   - School: Sunshine Preschool
   - Interests: Dance, Reading
   - Color: Purple (#9C27B0) or Cyan

#### B. Create Activities (10-15 activities)

**Navigate to Activities page** and create:

**For Emma (Pink/Red):**
1. Soccer Practice
   - Day: Monday, Wednesday, Friday
   - Time: 4:00 PM - 5:30 PM
   - Location: City Sports Complex
   - Recurring: Weekly (Mon, Wed, Fri)

2. Piano Lessons
   - Day: Tuesday
   - Time: 3:30 PM - 4:30 PM
   - Location: Music Academy
   - Recurring: Weekly (Tuesday)

3. Art Class
   - Day: Saturday
   - Time: 10:00 AM - 12:00 PM
   - Location: Community Center
   - Recurring: Weekly (Saturday)

**For Noah (Blue):**
4. Basketball Practice
   - Day: Tuesday, Thursday
   - Time: 5:00 PM - 6:30 PM
   - Location: School Gym
   - Recurring: Weekly (Tue, Thu)

5. Robotics Club
   - Day: Wednesday
   - Time: 3:00 PM - 5:00 PM
   - Location: Lincoln Elementary
   - Recurring: Weekly (Wednesday)

6. Math Tutoring
   - Day: Monday
   - Time: 3:30 PM - 4:30 PM
   - Location: Learning Center
   - Recurring: Weekly (Monday)

**For Olivia (Purple/Cyan):**
7. Dance Class
   - Day: Monday
   - Time: 4:00 PM - 5:00 PM
   - Location: Dance Studio
   - Recurring: Weekly (Monday)

8. Story Time
   - Day: Friday
   - Time: 10:00 AM - 11:00 AM
   - Location: Public Library
   - Recurring: Weekly (Friday)

**One-time Events (Today or This Week):**
9. Doctor Appointment (Emma)
   - Today at 2:00 PM
   - Location: Pediatric Clinic

10. Playdate (Olivia)
    - Tomorrow at 3:00 PM
    - Location: Park

11. School Play (Noah)
    - Friday at 7:00 PM
    - Location: School Auditorium

### Step 4: Capture Screenshots

#### Screenshot #1: Dashboard / Home

1. **Navigate to Dashboard** (Home icon)
2. **Verify you see:**
   - Today's activities
   - Upcoming events
   - Color-coded cards
   - Stats/overview

3. **Capture:**
   - **Chrome DevTools method:**
     - Press `Ctrl+Shift+P` (Windows) or `Cmd+Shift+P` (Mac)
     - Type: "Capture screenshot"
     - Select: **"Capture screenshot"** (full size)
     - OR Select: **"Capture node screenshot"** (select the main content)

   - **OR Manual method:**
     - Windows: `Windows + Shift + S` (Snipping Tool)
     - Mac: `Cmd + Shift + 4` (Screenshot)
     - Crop to just the phone viewport

4. **Save as:** `01_dashboard_home.png`

#### Screenshot #2: Calendar Month View

1. **Navigate to Calendar page**
2. **Select Month View** (if not default)
3. **Verify you see:**
   - Full month calendar
   - Multiple colored dots/events on different days
   - Today highlighted
   - Navigation arrows

4. **Capture screenshot**
5. **Save as:** `02_calendar_month.png`

#### Screenshot #3: Child Profiles

1. **Navigate to Children page**
2. **Verify all 3 children are visible:**
   - Names, ages, colors visible
   - School information shown
   - Clean, organized layout

3. **Capture screenshot**
4. **Save as:** `03_child_profiles.png`

#### Screenshot #4: Activity Creation

1. **Navigate to Activities page**
2. **Click "Add Activity" button**
3. **Fill in some fields** (don't submit):
   - Title: "Swimming Lessons"
   - Child: Select one
   - Date: Tomorrow
   - Time: 2:00 PM - 3:00 PM
   - Show recurring options expanded

4. **Capture screenshot**
5. **Save as:** `04_activity_create.png`
6. **Cancel** (don't save)

#### Screenshot #5: Calendar Week View (Alternative to Co-Parent)

Since co-parent might be hard to set up for screenshots:

1. **Navigate to Calendar**
2. **Switch to Week View**
3. **Verify:**
   - Week layout visible
   - Color-coded activities
   - Multiple children's activities shown

4. **Capture screenshot**
5. **Save as:** `05_calendar_week.png`

**OR if you have co-parent access:**
- Navigate to Co-Parent Management
- Show shared children list
- Capture that screen

#### Screenshot #6: Activity List

1. **Navigate to Activities page**
2. **Apply a filter** (by child or date)
3. **Verify:**
   - List of activities visible
   - Color-coded cards
   - Filter chips at top
   - Status indicators

4. **Capture screenshot**
5. **Save as:** `06_activity_list.png`

#### Screenshot #7: Settings / Profile (Optional)

1. **Navigate to Settings or Profile**
2. **Show:**
   - User profile information
   - Settings options
   - Premium features indicator

3. **Capture screenshot**
4. **Save as:** `07_settings_profile.png`

#### Screenshot #8: Calendar Day View (Optional)

1. **Navigate to Calendar**
2. **Switch to Day View**
3. **Select a busy day** (multiple activities)
4. **Verify:**
   - Detailed schedule view
   - Time slots visible
   - Multiple color-coded activities

5. **Capture screenshot**
6. **Save as:** `08_calendar_day.png`

### Step 5: Check Screenshot Quality

After capturing, verify each screenshot:

**File Check:**
- [ ] File name follows convention (01_name.png, 02_name.png, etc.)
- [ ] Files are saved in `play-store-assets/screenshots/` folder

**Quality Check (open each file):**
- [ ] Resolution is clear (not blurry)
- [ ] All text is readable
- [ ] Colors look vibrant
- [ ] UI elements are sharp
- [ ] No browser UI visible (no address bar, no DevTools)
- [ ] Just the phone viewport content

**Resize if Needed:**
If screenshots are not exactly 1080 x 1920:
1. Open in image editor (Photoshop, GIMP, Paint.NET)
2. Resize canvas or image to 1080 x 1920 pixels
3. Keep aspect ratio if possible
4. Save as PNG

---

## 📱 Method 2: Real Android Device

If you prefer using an actual Android device:

### Step 1: Install the App

1. **Build the APK:**
   ```bash
   cd kivity-app
   npm run build-force
   npx cap sync android
   cd android
   ./gradlew assembleDebug
   ```

2. **Install on device:**
   ```bash
   adb install app/build/outputs/apk/debug/app-debug.apk
   ```

### Step 2: Set Up Test Data

- Follow the same data creation steps as Method 1
- Login and create child profiles
- Add activities

### Step 3: Capture Screenshots

1. **Take screenshot on Android:**
   - **Most devices:** Press `Power + Volume Down` simultaneously
   - **Samsung:** Press `Power + Home`
   - Screenshots save to Gallery/Photos

2. **Transfer to computer:**
   - USB cable → File transfer
   - Or upload to Google Photos/Drive
   - Or email to yourself

3. **Verify size:**
   - Screenshots should be 1080 x 1920 or higher
   - If not, you may need to resize

---

## 🎨 Method 3: Professional Mockups (Optional)

For the most professional look:

### Using Figma (Free)

1. **Get device mockup:**
   - Go to Figma.com (create free account)
   - Search for "Android phone mockup"
   - Or use: https://www.figma.com/community/file/785314185265843670

2. **Import screenshots:**
   - Upload your captured screenshots
   - Place inside phone mockup frame

3. **Add text overlays:**
   - Use text tool to add captions
   - Example: "See Your Family's Day at a Glance"
   - Font: Inter, Roboto, or SF Pro
   - Size: 32-48px
   - Color: #1F2937 or #06B6D4

4. **Export:**
   - Select artboard
   - Export as PNG
   - 2x resolution (2160 x 3840)
   - Then resize to 1080 x 1920

### Using Online Tools

**Mockuuups Studio (Paid but easy):**
- https://mockuuups.studio
- Upload screenshots
- Select Android phone mockup
- Download

**Placeit (Paid):**
- https://placeit.net
- Upload screenshots
- Choose mockup template
- Download

---

## 📋 Screenshot Checklist

### Before You Start
- [ ] Web app is accessible at https://kivity-anz.web.app
- [ ] Test account created and logged in
- [ ] 3 child profiles created with different colors
- [ ] 10-15 activities added across different days
- [ ] Chrome DevTools or device ready

### Screenshots to Capture (Minimum 2, Recommended 8)
- [ ] #1: Dashboard/Home ⭐ (REQUIRED)
- [ ] #2: Calendar Month View ⭐ (REQUIRED)
- [ ] #3: Child Profiles (Recommended)
- [ ] #4: Activity Creation (Recommended)
- [ ] #5: Calendar Week/Co-Parent (Recommended)
- [ ] #6: Activity List (Optional)
- [ ] #7: Settings/Profile (Optional)
- [ ] #8: Calendar Day View (Optional)

### After Capture
- [ ] All screenshots saved with proper file names
- [ ] Files are PNG format
- [ ] Checked quality (clear, readable, vibrant)
- [ ] Organized in `play-store-assets/screenshots/` folder
- [ ] Ready for upload or further editing

---

## 🎯 Quick Tips

### For Best Results:

1. **Lighting/Colors:**
   - Use screenshots in light mode (better visibility)
   - Ensure colors are vibrant (cyan, purple, pink visible)
   - Check contrast (text readable on backgrounds)

2. **Data:**
   - Use realistic names (not "Test Test")
   - Use realistic activities (not "Activity 1")
   - Show variety (different children, different colors)

3. **Timing:**
   - Best to show "today" and "this week" activities
   - Shows app is active and in use
   - More relatable to users

4. **Clean UI:**
   - No error messages visible
   - No loading spinners frozen
   - No empty states (unless intentional)
   - No debug information

### Common Issues:

**Screenshots too small:**
- Chrome DevTools: Check zoom is at 100%
- Ensure device selected is high-res (Pixel 5)
- Capture at 2x and resize down

**Screenshots too large:**
- Use image editor to resize to 1080 x 1920
- Keep aspect ratio
- Don't crop too much content

**Blurry screenshots:**
- Don't use JPG (use PNG)
- Don't over-compress
- Capture at native resolution
- Use high-quality export settings

---

## 📊 Expected Results

After completing this guide, you should have:

- ✅ **2-8 high-quality screenshots** (1080 x 1920 pixels)
- ✅ **Organized in folder** with proper naming
- ✅ **Showing key features** of the app
- ✅ **Ready for Play Store upload**

**Total time:** 30-60 minutes (depending on method)

---

## 🚀 Next Steps After Screenshots

1. **Review all screenshots** - Make sure they look good
2. **Optional: Add device frames** - Using Figma or mockup tools
3. **Optional: Add text captions** - Highlighting benefits
4. **Create feature graphic** (1024 x 500) - App logo + tagline
5. **Upload to Play Console** - Along with AAB file

---

## 💡 Pro Tips

1. **Take extra screenshots** - Capture more than you need
2. **Different states** - Show both empty and populated states
3. **Error-free** - Make sure no errors visible
4. **Consistent data** - Same children/activities across screenshots
5. **Test first** - Take one screenshot and check quality before continuing

---

**Need Help?**

If you get stuck:
1. Check the main SCREENSHOT_GUIDE.md for more details
2. Review sample screenshots online (search "family organizer app screenshots")
3. Keep it simple - even basic screenshots work well

---

*Ready to create amazing Play Store screenshots!*
*Estimated time: 30-60 minutes*
*Start with Method 1 (Chrome DevTools) for easiest results*
