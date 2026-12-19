import React from 'react';
import { Route, Switch } from 'wouter';

const App = () => {
    return (
        <div className="bg-white min-h-screen">
            <Switch>
                <Route path="/use">
                    <div className="p-8 text-center">
                        <h1 className="text-2xl font-bold mb-4">Calendar Icons Generator App</h1>
                        <p className="text-gray-600">App functionality will be migrated here (Phase 5)</p>
                    </div>
                </Route>
                <Route>
                    <div className="p-8 text-center text-red-500">404: Page Not Found</div>
                </Route>
            </Switch>
        </div>
    );
};

export default App;
