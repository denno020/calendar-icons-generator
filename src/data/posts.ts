export interface Post {
  title: string;
  slug: string;
  date: string;
  html: string;
}

const posts: Post[] = [
  {
    title: 'Bug Fixes. Release 1.2.1',
    slug: 'bug-fixes-release-1-2-1',
    date: '9th March 2021',
    html: `
<p><strong>Bug Fixes</strong></p>
<p>With great thanks to Udi, we've been able to identify and fix a bug with the Design Previews for month icon generation, as well as update the folder structure of the zip created when generating month icons</p>
    `
  },
  {
    title: 'Feature Requests! Release 1.2.0',
    slug: 'feature-requests-release-1-2-0',
    date: '21st February 2021',
    html: `
<p>I've had many people requesting a certain feature be added, so I've finally gone ahead and implemented it!</p>
<p><strong>New Features</strong></p>
<ul>
<li>
<em>Swap Day-of-the-Week name for Month name!</em>
<p>The most requested feature and now it's here. You can choose to display the name of the month in the header, or the day of the week</p>
</li>
<li>
<em>Generate Blank Month Icons</em>
<p>It's been "Coming Soon" for a while, now it's finally here.</p>
<p>In the same vein as generating blank "day" icons, you can also generate blank "month" icons, with just the name of the month in the header, and no numbers in the body of the icon</p>
</li>
<li>
<em>New date formatting option</em>
<p>The technical term for the "st", "nd", "rd" or "th" part of a number is called the "ordinal"</p>
<p>I found that out when I was trying to name the new format!</p>
<p>That means there is now a third option for formatting the day, "01", "1" or "1st"</p>
</li>
<li>
<em>Icon Previews Moved to Generate Modal</em>
<p>A whole month's icons are now displayed as a preview in the Generate modal, rather than just the handful of icons that will fit within the available viewport</p>
</li>
</ul>
<p><strong>Bug Fixes</strong></p>
<p>No release would be complete without at least 1 bug fix:</p>
<p>The position of the text in the header didn't factor in the outline width very well, now it does.</p>
    `
  },
  {
    title: 'Truckload of new features! Release 1.1.0',
    slug: 'truckload-of-new-features-release-1-1-0',
    date: '14th June 2020',
    html: `
<p>I have been hard at work on Calendar Icons Generator over the past couple of weeks, implementing some improvements that I have had planned, but also implemented some feature requests from users in the community!</p>
<p><strong>New Features</strong></p>
<ul>
<li>
<em>Locale specific icons!</em>
<p>A huge feature request from the community. This is one that I've put a bit of work in to, but as I'm an English speaker, there may be some shortcomings.</p>
<p>I would very much love to hear suggestions for how to improve this feature.</p>
</li>
<li>
<em>Generate Modal</em>
<p>The Calendar Year select option has now been moved to a new Generate Modal.</p>
<p>This modal will give me more flexibility to add extra features relative to the generation of icons.</p>
</li>
<li>
<em>Generate icons without a date</em>
<p>This was also a feature request from the community.</p>
<p>Using the new Generate Modal, select the "Include empty days icons?" checkbox so that the output zip file will also have a "Weekdays" folder, with date-less weekday icons</p>
</li>
<li>
<em>Generate Month Icons</em>
<p>Another feature request from the community!</p>
<p>In the Dashboard, use the "Switch to Months" button in the header to change to designing month based icons.</p>
<p>When hitting generate, 12 icons will be created, one for each month of the year.</p>
</li>
<li>
<em>Outline Thickness</em>
<p>The thickness of the outline is now adjustable</p>
</li>
<li>
<em>Outline Radius</em>
<p>The radius of the icon can now be updated, to go from square to almost circular.</p>
<p>There is some room for improvement in this feature in the future, mainly updating so that it can actually go to circular, but that will have a lot of flow on effects on the header and day of week/month names</p>
</li>
<li>
<em>Manage Fonts</em>
<p>The app has always had the ability to add custom fonts, but now those custom fonts that have been added can be managed.</p>
<p>This new modal will also give me the ability to add another feature in the not too distant future, perhaps related to the use of online fonts...</p>
</li>
</ul>
<p><strong>Bug Fixes</strong></p>
<p>There has been a single bug fix in this release also:</p>
<p>Previously, the Generate button would update to "Generating" at an inconsistent time. This wouldn't give great feedback of what the app was doing. I've refactored the code slightly so that the button will update to "Generating" immediately, which results in better feedback to the user</p>
<p><strong>Development Support</strong></p>
<p>Lastly, you'll now see in the Success modal after generating icons that there is a link to my PayPal.me. If you've found Calendar Icons Generator useful, and are able to, any support will be greatly appreciated.</p>
<p>Instead, if you just share the application, that would be fantastic also!</p>
    `
  },
  {
    title: 'New dashboard UI! Release 1.0.0',
    slug: 'new-dashboard-ui-release-1-0-0',
    date: '3rd May 2020',
    html: `
<p>The updated dashboard UI has finally been launched</p>
<p>There is also a couple of new features along with the dashboard</p>
<p><strong>Sharing!</strong></p>
<p>You can now get a unique URL that you can share with your friends, in our Reddit community or just save so you can come back and tweak later</p>
<p><strong>New Colour Picker</strong></p>
<p>The OS level colour pickers worked, but their UI is inconsistent, so I decided to replace it with a new JavaScript based colour picker. I'm very happy with the result, hopefully you are too!</p>
<p><strong>System Preference for Dark Mode</strong></p>
<p>Dark mode was already available in the app, but now it will check your system setting too! If you haven't set dark mode manually, but you have that preference set in your browser, then the app will adhere to that preference</p>
    `
  },
  {
    title: 'Application refactored to use NextJS! Release 0.3.0',
    slug: 'application-architecture-nextjs-release-0-3-0',
    date: '9th March 2020',
    html: `
<p>The application has just gone through a complete re-write away from Svelte/Sapper and toward NextJS/React.</p>
<p>There are a few reasons for this, but one of the main ones is that too many times I had to fight against the stack in
order to achieve something I wanted</p>
<p>I don't expect there won't be any more fighting the tech stack now that we're on NextJS, but at least there is a bigger community to get help from</p>
<p>Stay tuned for the next update, we're working on a brand new dashboard, with some more features!</p>
    `
  },
  {
    title: 'Dark Mode! Release 0.2.1',
    slug: 'dark-mode-release-0-2-1',
    date: '22nd January 2020',
    html: `
<p><strong>New Feature</strong></p>
<p>
This release introduced a dark mode UI. There are some teething issues with it, and I will work on them with the dashboard overhaul
that is coming in the very near future 🤩.
</p>
    `
  },
  {
    title: 'Big New Features in Release 0.2.0',
    slug: 'big-new-features-release-0-2-0',
    date: '7th October 2019',
    html: `
<p><strong>Big New Font Features</strong></p>
<p>This update brings the ability to change the font used for the icon.</p>
<p>
Not only can you select from any of the fonts that the app suggests, 
you can even select any font that you know you have on your system!
</p>
<p>
To add your own custom font, simply enter the name of the font, as it appears in your system, into the custom font input box, and click Add.
The application will run a quick check to make sure the font exists, so don't worry about incorrect spelling, the app will let you know if it works
</p>
<p>
Added fonts will appear at the top of the list, so they're easily found, and you will only need to add them once per device!
Your custom fonts will be stored locally on your device, in your browser cache. If that cache is cleared, then your custom installed fonts will
be forgotten, and will need to be added again before they can be used.
</p>
<p><strong>Adjustable Header Height</strong></p>
<p>
In order to fit larger header fonts, the height of the header is now adjustable! The value is not an exact pixel value, so just play with the number
until the header <em>feels</em> right.
</p>
<p>As the header height grows/shrinks, the date will do its best to stay in the center of the reamaining space!</p>
<p><strong>Date Format can be changed</strong></p>
<p>To lead or not to lead, that is the question you can now answer. Leading zero's are now optional for the icons date value.</p>
<p><strong>Bug Fix</strong></p>
<p>
As with any application that is in its early days, the generator has some bugs. This update fixes one of them, by introducing a feature.
I noticed on linux machines, the fonts size for day of week was rather large compared to other operating systems, so that was the main driving
force behind making the day of week font size adjustable.
</p>
    `
  },
  {
    title: 'Release 0.1.0',
    slug: 'release-0-1-0',
    date: '25th September 2019',
    html: `
<p><strong>Features</strong></p>
<ul>
  <li>Change background colour</li>
  <li>Change date number colour</li>
  <li>Change header colour</li>
  <li>Remove header</li>
  <li>Change day of week display</li>
  <li>Remove day of week display</li>
  <li>Change outline colour</li>
  <li>Remove outline</li>
</ul>
<p>When header <em>and</em> day of week are removed, then the date number will move up to be centered within the icon</p>
    `
  }
];

export default posts.map(post => ({
  ...post,
  html: post.html.trim().replace(/^\s+/gm, '')
}));
