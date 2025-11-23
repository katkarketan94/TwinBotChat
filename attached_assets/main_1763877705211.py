"""
Main entry point for Customer Twin Generator API
Optimized for deployment on Replit, Render, or similar platforms
"""

from twin_api import app
import os

if __name__ == '__main__':
    # Get port from environment variable (for deployment platforms)
    port = int(os.environ.get('PORT', 5000))
    
    # Run the Flask app
    # host='0.0.0.0' makes it accessible externally
    app.run(host='0.0.0.0', port=port, debug=False)
