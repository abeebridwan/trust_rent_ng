import { NextResponse } from "next/server"
import { createClient, createAdminClient } from "@/utils/supabase/server"
import { Resend } from "resend"
import { nextLinkbyRole, normalizePublicRole } from "@/utils/roleRoute"
import { getEmailHtml, getWelcomeEmailHtml } from "@/utils/email";
import {
  createOtpVerificationToken,
  hashOtp,
  isRateLimited,
  verifyOtpVerificationToken,
} from "@/utils/authSecurity";

const resend = new Resend(process.env.RESEND_API_KEY!)

async function createRoleProfile(
  supabase: ReturnType<typeof createAdminClient>,
  profileId: string,
  role: string
) {
  if (role === "landlord") {
    return supabase.from("landlord_profiles").insert({ profile_id: profileId });
  }

  if (role === "tenant") {
    return supabase.from("tenant_profiles").insert({ profile_id: profileId });
  }

  return { error: null };
}

export async function POST(req: Request) {
  const clientSupabase = await createClient()
  const adminSupabase = createAdminClient()

  // Detect if request is JSON or FormData
  const contentType = req.headers.get("content-type") || ""

  let action, email, code, role, password, full_name, verificationToken, avatarFile

  if (contentType.includes("application/json")) {
    const body = await req.json()
    action = body.action
    email = body.email
    code = body.code
    role = body.role
    password = body.password
    full_name = body.full_name
    verificationToken = body.verificationToken
  } else if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData()
    action = formData.get("action") as string
    email = formData.get("email") as string
    role = formData.get("role") as string
    password = formData.get("password") as string
    full_name = formData.get("full_name") as string
    verificationToken = formData.get("verificationToken") as string
    avatarFile = formData.get("avatar") as File | null
  }


  if (action === "send") {
    if (isRateLimited(`signup-send:${email}`, 5)) {
      return NextResponse.json(
        { success: false, proceed: false, exist: false, message: "Please wait before requesting another code." },
        { status: 429 }
      )
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const salt = process.env.OTP_SALT!
    const hashedOtp = hashOtp(otp, salt)
    const hashedEmail = hashOtp(email, salt)
    // Insert hashed OTP into Supabase
    try {

        const { data: existingUser } = await adminSupabase
        .from('profiles')
        .select('*')
        .eq('email', email)
        .single()

      if (existingUser) {
        return NextResponse.json({ proceed: false, exist: true });
      }
  
      await adminSupabase.from("otps").delete().eq("email", hashedEmail).eq("used", false);
      const { error } = await adminSupabase.from("otps").insert({
        email: hashedEmail,
        code: hashedOtp,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        used: false,
      })

      if (error) {
        console.error("Supabase insert error:", error)
        throw new Error("Unable to generate OTP at this time")
      }
    } catch (dbError) {
      console.error("Database error:", dbError)
      return NextResponse.json(
        { success: false, proceed: false, exist: false, message: "Unable to generate OTP. Please try again." },
        { status: 500 }
      )
    }

    // Send OTP email
    try {
      await resend.emails.send({
        from: "merittadmin@meritt.live",
        to: email,
        subject: "[Vetarent] Verification Code",
        html: getEmailHtml(otp),
        attachments: [
          {
            "path": "https://trust-rent-ng.vercel.app/Logo/Logo-2.png",
            "filename": "Logo-2.png",
            "contentId": "logo-image",
          },
        ],
      })
    } catch (emailError) {
      console.error("Resend email error:", emailError)
      return NextResponse.json(
        { success: false, proceed: false, exist: false,  message: "OTP was generated but email could not be sent." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, proceed: true, exist: false })
  }


  if (action === "resend") {
    if (isRateLimited(`signup-resend:${email}`, 5)) {
      return NextResponse.json(
        { success: false, message: "Please wait before requesting another code." },
        { status: 429 }
      )
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const salt = process.env.OTP_SALT!
    const hashedOtp = hashOtp(otp, salt)
    const hashedEmail = hashOtp(email, salt)
    // Insert hashed OTP into Supabase
    try {
      const {error: deleteError } =await adminSupabase.from("otps").delete().eq("email", hashedEmail).eq("used", false);
      
      if (deleteError) {
        console.error("Supabase delete otp error:", deleteError)
        return NextResponse.json(
        { success: false, message:  "otp resend unsuccessful"},
        { status: 500 })
      } 

      const { error } = await adminSupabase.from("otps").insert({
        email: hashedEmail,
        code: hashedOtp,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        used: false,
      })

      if (error) {
        console.error("Supabase insert error:", error)
        throw new Error("Unable to generate new OTP at this time")
      }
    } catch (dbError) {
      console.error("Database error:", dbError)
      return NextResponse.json(
        { success: false, message: "Unable to generate new OTP. Please try again." },
        { status: 500 }
      )
    }

    // Send OTP email
    try {
      await resend.emails.send({
        from: "merittadmin@meritt.live",
        to: email,
        subject: "[Vetarent] New Verification Code",
        html: getEmailHtml(otp),
        attachments: [
          {
            "path": "https://trust-rent-ng.vercel.app/Logo/Logo-2.png",
            "filename": "Logo-2.png",
            "contentId": "logo-image",
          },
        ],
      })
    } catch (emailError) {
      console.error("Resend email error:", emailError)
      return NextResponse.json(
        { success: false, message: "OTP was generated but email could not be sent." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  }

  if (action === "verify") {
    try {
      if (isRateLimited(`signup-verify:${email}`, 10)) {
        return NextResponse.json({ error: "Too many attempts. Please request a new code." }, { status: 429 });
      }

      const salt = process.env.OTP_SALT!;
      const hashedEmail = hashOtp(email, salt)

      const { data: otpRecord, error: otpError } = await adminSupabase
        .from("otps")
        .select("*")
        .eq("email", hashedEmail)
        .gte("expires_at", new Date().toISOString())
        .eq("used", false)
        .single();

      if (otpError || !otpRecord) {
        return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
      }

      const { code: storedHash } = otpRecord;
      const inputHash = hashOtp(code, salt);

      if (inputHash === storedHash) {
        // delete OTP confirmed
        await adminSupabase.from("otps").delete().eq("id", otpRecord.id).eq("used", false);
      } else {
        return NextResponse.json({ error: "Invalid code" }, { status: 400 });
      }
    
      return NextResponse.json({
        success: true,
        proceed: true,
        exist: false,
        verificationToken: createOtpVerificationToken(email, "signup"),
      });
          
    } catch (error) {
      console.error("OTP verification error:", error);
      return NextResponse.json(
        { success: false, message: "OTP verification failed." },
        { status: 500 }
      );
    }
  }


  if(action === "proceed"){
    const signupRole = normalizePublicRole(role)

    if (!signupRole) {
      return NextResponse.json({ error: "Invalid signup role" }, { status: 400 })
    }

    if (!verifyOtpVerificationToken(verificationToken, email, "signup")) {
      return NextResponse.json({ error: "Email verification expired. Please verify your email again." }, { status: 403 })
    }

     const { data: newUser, error: newUserError } = await adminSupabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: full_name, 
          role: signupRole,
          roles: [signupRole],
        }
      })

      if (newUserError) {
        console.error("createUserError", newUserError)
        return NextResponse.json({ error: newUserError.message }, { status: 400 })
      }


      if (newUser) {
        const user = newUser.user
        let avatarPath: string | null = null

        if (avatarFile) {
          avatarPath = `${user.id}/${full_name}/${Date.now()}-${avatarFile.name}`;

          const { error: uploadError } = await adminSupabase.storage
            .from("avatars") // 👈 private bucket
            .upload(avatarPath, avatarFile, {
              upsert: true,
              contentType: avatarFile.type,
            });

          if (uploadError) {
            console.error("Upload error:", uploadError.message)
            avatarPath = null
            throw new Error("Avatar upload failed: " + uploadError.message);
          }
        }

        const { error: updateError } = await adminSupabase.auth.admin.updateUserById(user.id, {
            user_metadata: {
              ...user.user_metadata, // Keep existing metadata
              avatar_url: avatarPath,
            }
          })
          
          if (updateError) {
            console.error("updateMetaError", updateError)
            throw new Error("auth user metadata for for avatarPath/avatar_url...  not updated")
          }

        const {error: insertError} = await adminSupabase.from('profiles').insert({
          id: user.id,
          name: full_name,
          roles: [signupRole],
          email: user.email,
          avatar_url: avatarPath,
          providers:["Direct"]
        })

        if (insertError) {
          console.error("insertError", insertError)
          return NextResponse.json({ error: insertError.message }, { status: 400 })
        }

        const { error: roleProfileError } = await createRoleProfile(
          adminSupabase,
          user.id,
          signupRole
        );

        if (roleProfileError) {
          console.error("roleProfileError", roleProfileError)
          return NextResponse.json({ error: roleProfileError.message }, { status: 400 })
        }

        // Send welcome email
        try {
          await resend.emails.send({
            from: "merittadmin@meritt.live",
            to: email,
            subject: "Welcome to Vetarent!",
            html: getWelcomeEmailHtml(full_name || email),
            attachments: [
              {
                path: "https://trust-rent-ng.vercel.app/Logo/Logo-2.png",
                filename: "Logo-2.png",
                contentId: "logo-image",
              },
            ],
          });
        } catch (emailError) {
          console.error("Resend email error:", emailError);
        }

        // sign in user
        const { error: signInerror } = await clientSupabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInerror) {
          console.error("signInUserError", signInerror)
          return NextResponse.json({ error: signInerror.message }, { status: 400 })
        }

        const next = nextLinkbyRole(signupRole)
        
       return NextResponse.json({success: true, url:next })
        
    }
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
}
