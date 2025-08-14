import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Smartphone, QrCode, Download } from "lucide-react";

export default function MobilePreview() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">RedThread Mobile App</h1>
          <p className="text-gray-600">Career Intelligence Platform - Mobile Experience</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {/* Mobile App Mockup */}
          <div className="flex justify-center">
            <div className="bg-black rounded-3xl p-2 shadow-2xl">
              <div className="bg-white rounded-2xl w-72 h-[600px] overflow-hidden">
                {/* Status Bar */}
                <div className="bg-gray-900 text-white text-xs py-1 px-4 flex justify-between">
                  <span>9:41</span>
                  <span>100%</span>
                </div>
                
                {/* App Content */}
                <div className="p-6 h-full bg-gradient-to-b from-blue-50 to-white">
                  <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-blue-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <span className="text-white font-bold text-xl">RT</span>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">RedThread</h2>
                    <p className="text-sm text-gray-600">Career Intelligence</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-white rounded-lg p-4 shadow-sm border">
                      <h3 className="font-semibold text-gray-800 mb-2">Resume Analysis</h3>
                      <p className="text-sm text-gray-600">AI-powered resume insights</p>
                    </div>
                    
                    <div className="bg-white rounded-lg p-4 shadow-sm border">
                      <h3 className="font-semibold text-gray-800 mb-2">Job Matching</h3>
                      <p className="text-sm text-gray-600">Find perfect career opportunities</p>
                    </div>
                    
                    <div className="bg-white rounded-lg p-4 shadow-sm border">
                      <h3 className="font-semibold text-gray-800 mb-2">Career Insights</h3>
                      <p className="text-sm text-gray-600">Professional growth analytics</p>
                    </div>
                  </div>

                  <div className="absolute bottom-20 left-6 right-6">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg">
                      Get Started
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5" />
                  How to Preview Mobile App
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">1. Install Expo Go</h4>
                  <p className="text-sm text-gray-600">Download "Expo Go" app from App Store or Google Play</p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold">2. Install Dependencies</h4>
                  <code className="block bg-gray-100 p-2 rounded text-sm">
                    cd mobile-app && npm install
                  </code>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold">3. Start Expo Server</h4>
                  <code className="block bg-gray-100 p-2 rounded text-sm">
                    npx expo start --tunnel
                  </code>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-semibold">4. Scan QR Code</h4>
                  <p className="text-sm text-gray-600">Use Expo Go app to scan the QR code that appears in the console</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5" />
                  Mobile App Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    Resume upload and analysis on mobile
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    Job search and matching
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    Career progress tracking
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    Push notifications for opportunities
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    Offline resume access
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="text-center">
          <Card className="inline-block">
            <CardContent className="p-6">
              <div className="text-yellow-600 mb-4">
                <Download className="h-8 w-8 mx-auto" />
              </div>
              <h3 className="font-semibold mb-2">Dependencies Required</h3>
              <p className="text-sm text-gray-600 mb-4">
                The mobile app needs Expo dependencies installed to generate the QR code preview.
              </p>
              <p className="text-xs text-gray-500">
                Run the installation commands above to enable mobile preview.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}