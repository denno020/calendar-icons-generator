import React, { useState } from 'react';
import UseApp from './UseApp';

export default function SignUp() {
  const [userEmail, setUserEmail] = useState('');

  /**
   * Send request to Mailchimp to add user to mailing list
   */
  function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    submitForm();
  }

  function submitForm() {
    // Analytics.FireEvent('Get Started', {
    //   event_category: 'started_app',
    //   event_label: 'Landing'
    // });

    if (userEmail === '') {
      return;
    }

    // Analytics.FireEvent('Signup Attempted', {
    //   event_category: 'general',
    //   event_label: 'Landing'
    // });

    // Mailchimp integration would go here
  }

  return (
    <div className="sign-up" id="mc_embed_signup">
      <form
        action="https://dev.us4.list-manage.com/subscribe/post-json?u=ae62805c4d35e3d2eeeb135ef&amp;id=7a5555520e"
        method="post"
        id="mc-embedded-subscribe-form"
        name="mc-embedded-subscribe-form"
        className="validate"
        target="_blank"
        onSubmit={handleSubmitForm}
        noValidate
      >
        <div id="mc_embed_signup_scroll">
          <div className="mc-field-group">
            <input
              type="email"
              value={userEmail}
              onChange={e => setUserEmail(e.target.value)}
              name="EMAIL"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              id="mce-EMAIL"
              placeholder="Enter email for updates"
            />
          </div>
          <div className="mc-field-group input-group hidden">
            <input
              type="hidden"
              value="1"
              name="group[68347][1]"
              id="mce-group[68347]-68347-0"
            />
          </div>
          {/* real people should not fill this in and expect good things - do not remove this or risk form bot signups */}
          <div
            style={{ position: 'absolute', left: '-5000px' }}
            aria-hidden="true"
          >
            <input
              type="text"
              name="b_ae62805c4d35e3d2eeeb135ef_7a5555520e"
              tabIndex={-1}
              defaultValue=""
            />
          </div>
        </div>
        <div className="hidden">
          <input
            type="submit"
            value="Subscribe"
            name="subscribe"
            id="mc-embedded-subscribe"
            className="button"
          />
        </div>

        <div className="pt-4">
          <UseApp
            className="block md:inline-block"
            label="Get Started"
            beforeClick={submitForm}
          />
        </div>
      </form>
    </div>
  );
}
