# MilestoneQuest

**Small Steps. Big Progress.**

## Overview

MilestoneQuest is a goal-tracking mobile application that helps users achieve long-term objectives by breaking them down into smaller, manageable micro-steps. The application focuses on productivity, consistency, and progress tracking through a simple and intuitive user experience.

Many individuals struggle to accomplish large goals because they often feel overwhelming. MilestoneQuest addresses this challenge by allowing users to divide goals into actionable tasks, making progress easier to track and achieve.

---

# Problem Statement

People frequently set ambitious goals but fail to complete them due to poor planning, lack of motivation, and the absence of a structured tracking mechanism. Traditional task management applications often focus on individual tasks rather than long-term goal achievement.

MilestoneQuest provides a structured solution that enables users to break goals into smaller milestones and monitor progress effectively.

---

# Objectives

* Help users organize and manage personal goals.
* Break large goals into smaller actionable micro-steps.
* Track progress efficiently.
* Improve productivity and consistency.
* Provide a secure and user-friendly mobile experience.

---

# Features

## User Authentication

* User registration using email and password.
* Secure login functionality.
* Session management using Supabase Authentication.

## Goal Management

* Create new goals.
* Add descriptions to goals.
* Set deadlines.
* Manage active and completed goals.

## Micro-Step Tracking

* Divide goals into smaller tasks.
* Mark individual micro-steps as completed.
* Monitor completion status in real time.

## Progress Monitoring

* Automatic progress calculation.
* Goal completion tracking.
* Visual representation of completed and remaining steps.

## Today's Micro Step

* Displays a recommended micro-step from active goals.
* Encourages daily progress and consistency.

## Secure Data Access

* Row Level Security (RLS) implementation.
* Users can only access and modify their own data.

---

# Technology Stack

## Frontend

* React Native
* Expo
* JavaScript
* React Navigation

## Backend

* Supabase

## Database

* PostgreSQL (Supabase Database)

## Authentication

* Supabase Auth

## Development Tools

* Visual Studio Code
* Expo Go
* Git
* GitHub

---

# System Architecture

```text
React Native Application
           |
           v
React Navigation
           |
           v
Supabase Authentication
           |
           v
Supabase PostgreSQL Database
```

---

# Database Schema

## Profiles Table

| Column     | Type      |
| ---------- | --------- |
| id         | UUID      |
| created_at | Timestamp |

## Goals Table

| Column      | Type      |
| ----------- | --------- |
| id          | UUID      |
| user_id     | UUID      |
| title       | Text      |
| description | Text      |
| deadline    | Date      |
| completed   | Boolean   |
| created_at  | Timestamp |

## Micro Steps Table

| Column    | Type    |
| --------- | ------- |
| id        | UUID    |
| goal_id   | UUID    |
| step_text | Text    |
| completed | Boolean |

---

# Security

MilestoneQuest uses Supabase Row Level Security (RLS) policies to ensure that:

* Users can only view their own goals.
* Users can only update their own records.
* Unauthorized access is prevented.
* User data remains isolated and secure.

---

# Future Enhancements

* Push Notifications for deadlines and reminders.
* Daily productivity streak tracking.
* Goal categories and organization features.
* Achievement badges and rewards.
* AI-powered goal recommendations.
* Dark mode support.

---

# Conclusion

MilestoneQuest demonstrates the use of modern mobile development technologies to create a secure, scalable, and user-friendly productivity application. By combining React Native, Expo, Supabase, and PostgreSQL, the application provides an effective solution for goal tracking and personal productivity management.
