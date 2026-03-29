# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0.0] - 2026-03-29

### Added
- Initial URL shortener service implementation
- Create short links with auto-generated Base62 codes from auto-increment IDs
- Support for custom short codes with validation
- URL canonicalization (lowercase hostname, add protocol, remove trailing slash, remove default ports)
- Click tracking and analytics with referrer breakdown
- Soft delete pattern to preserve analytics data
- HTTP API with Express (create, list, get, delete, stats endpoints)
- CLI tool for managing short links (create, list, info, stats, delete, serve commands)
- Simple web interface for creating and managing short links
- SQLite database with better-sqlite3 (WAL mode for concurrent reads)
- Comprehensive test suite (48 tests passing)
- URL validation (required, max 2048 chars, valid protocol)
- Short code validation (3-50 chars, valid characters, no leading/trailing hyphens/underscores)
- Auto-refresh web interface every 30 seconds
- Copy to clipboard functionality
- Mobile-responsive layout

### Infrastructure
- Node.js + Express + SQLite stack
- Jest testing framework with 90% coverage threshold
- better-sqlite3 for synchronous database operations
- CommonJS modules for Jest compatibility
- Layered architecture: db/, services/, routes/, cli/, validators/, errors/, config/
