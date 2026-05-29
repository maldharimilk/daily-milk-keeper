# Fix Git Account - Use maldharimilk Account

## 🔴 Problem
Your local Git is configured with `usernamehunter-com` account, but Vercel project requires `maldharimilk` account. This blocks auto-deployments.

## ✅ Solution: Configure Git to Use maldharimilk Account

### Step 1: Check Current Git Config

Run in terminal:
```bash
cd F:\Maldhari.in\daily-milk-keeper-main
git config user.name
git config user.email
```

You'll see:
- `user.name`: `Username Hunter`
- `user.email`: `usernamehunter.com@gmail.com`

### Step 2: Change Git Config to maldharimilk Account

Run these commands (replace with YOUR actual maldharimilk account details):

```bash
cd F:\Maldhari.in\daily-milk-keeper-main

# Set Git username and email for maldharimilk account
git config user.name "maldharimilk"
git config user.email "your-maldharimilk-email@gmail.com"  # Replace with actual email

# Verify changes
git config user.name
git config user.email
```

**⚠️ Important**: Replace `your-maldharimilk-email@gmail.com` with the actual email associated with your `maldharimilk` GitHub account.

### Step 3: Configure GitHub Credentials

If you're using HTTPS (which you are), you need to use GitHub credentials for `maldharimilk` account:

#### Option A: Use GitHub Personal Access Token (Recommended)

1. **Create GitHub Personal Access Token**:
   - Go to: https://github.com/settings/tokens
   - Click **"Generate new token"** → **"Generate new token (classic)"**
   - Name: `Vercel Deployment`
   - Scopes: Check ✅ `repo` (all)
   - Click **"Generate token"**
   - **COPY THE TOKEN** (you won't see it again!)

2. **Use Token as Password**:
   - Next time you push, when prompted for password:
     - Username: `maldharimilk`
     - Password: **Paste the token** (not your GitHub password)

#### Option B: Update Remote URL with Credentials

```bash
cd F:\Maldhari.in\daily-milk-keeper-main

# Update remote URL (you'll need your GitHub username and token)
git remote set-url origin https://maldharimilk@github.com/maldharimilk/daily-milk-keeper.git

# Or if you want to be prompted each time:
git remote set-url origin https://github.com/maldharimilk/daily-milk-keeper.git
```

### Step 4: Test Git Push

1. Make a small change (or just add a commit):
   ```bash
   echo "# Test" >> test.txt
   git add test.txt
   git commit -m "Test commit from maldharimilk account"
   git push origin main
   ```

2. When prompted:
   - Username: `maldharimilk`
   - Password: Your GitHub Personal Access Token (not password)

3. **Check Vercel Dashboard**:
   - Go to: https://vercel.com/dashboard
   - Check if deployment is triggered (should NOT be blocked now)
   - Author should show **"maldharimilk"** (not usernamehunter-com)

### Step 5: Verify Fix

1. After push, check Vercel Dashboard → Deployments
2. Latest deployment should:
   - ✅ NOT show "blocked due to insufficient permissions"
   - ✅ Show author as **"maldharimilk"** or **"You"**
   - ✅ Auto-deploy successfully

## 🔄 Alternative: Use SSH Instead of HTTPS

If you prefer SSH (no password prompts):

1. **Generate SSH Key** (if you don't have one):
   ```bash
   ssh-keygen -t ed25519 -C "your-maldharimilk-email@gmail.com"
   ```

2. **Add SSH Key to GitHub**:
   - Copy public key: `cat ~/.ssh/id_ed25519.pub`
   - Go to: https://github.com/settings/keys
   - Click **"New SSH key"**
   - Paste key and save

3. **Update Remote URL**:
   ```bash
   git remote set-url origin git@github.com:maldharimilk/daily-milk-keeper.git
   ```

4. **Test**:
   ```bash
   git push origin main
   ```
   (Should work without password prompt)

## ✅ After Fix

Once configured correctly:
- ✅ Future pushes will use `maldharimilk` account
- ✅ Vercel will auto-deploy without permission errors
- ✅ Commits will show correct author
- ✅ No more "blocked due to insufficient permissions" errors

## 🔍 Quick Check

To verify everything is correct:

```bash
# Check Git config
git config user.name    # Should show: maldharimilk
git config user.email   # Should show: your maldharimilk email

# Check remote URL
git remote -v           # Should show: maldharimilk/daily-milk-keeper.git

# Check recent commits
git log --oneline -5    # Check author names
```

## ⚠️ If You Have Multiple GitHub Accounts

If you need to switch between accounts frequently, consider:
- Using SSH keys with different names
- Using Git Credential Manager
- Using `.git/config` per-project settings (already done above)
