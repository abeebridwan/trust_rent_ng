import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/utils/supabase/server'
import { Resend } from 'resend'
import { getWelcomeEmailHtml } from '@/utils/email'
import { getPostLoginUrl, getRegisteredRoles, nextLinkbyRole, normalizePublicRole } from '@/utils/roleRoute'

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

export async function GET(request: Request) {
const requestOrigin = new URL(request.url).origin

try {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  let next = searchParams.get('next') ?? '/properties?search=all'
  const role = normalizePublicRole(searchParams.get('role')) ?? "tenant"
  const flow = searchParams.get('flow') ?? "login"
  console.log(next, role, flow, "callback")
  if (!next.startsWith('/')) {
    next = '/'
  }
  
  if (code) {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()
    const {  data: sessionData, error } = await supabase.auth.exchangeCodeForSession(code)

    

    if (!error && sessionData) {
      let currentUser = sessionData.user
      const provider = currentUser.app_metadata.provider === 'google' ? 'Google' : 'Apple'

      
      // Create profile if it doesn't exist
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single()

      // After exchangeCodeForSession
       if (!existingProfile) {
        if (flow === "signup") {
          // ✅ Only create profile in signup flow
          await supabase.from('profiles').insert({
            id: currentUser.id,
            name: currentUser.user_metadata.full_name || currentUser.email,
            roles: [role],
            email: currentUser.email,
            avatar_url: currentUser.user_metadata.avatar_url || null,
            providers: [provider],
            })

            const { error: roleProfileError } = await createRoleProfile(
              adminSupabase,
              currentUser.id,
              role
            );

            if (roleProfileError) {
              console.error("roleProfileError", roleProfileError)
              throw new Error("role profile not created")
            }

            const { data: updatedSignupUser, error: signupUpdateError } = await adminSupabase.auth.admin.updateUserById(currentUser.id, {
              user_metadata: {
                ...currentUser.user_metadata,
                role,
                roles: [role],
              },
            })

            if (signupUpdateError) {
              console.error("signupUpdateError", signupUpdateError)
              throw new Error("auth user metadata not updated")
            }

            const { data: refreshedSignupSession, error: refreshSignupError } = await supabase.auth.refreshSession()
            if (refreshSignupError) {
              console.error("Failed to refresh signup session:", refreshSignupError)
            }
            currentUser = refreshedSignupSession?.user || updatedSignupUser.user || currentUser

            // Send welcome email
          try {
            await resend.emails.send({
              from: "merittadmin@meritt.live",
              to: currentUser.email!,
              subject: "Welcome to Vetarent!",
              html: getWelcomeEmailHtml(currentUser.user_metadata.full_name || currentUser.email!),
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
          } else {
              // 🚫 User tried to login but never signed up
              // Delete their auth.users row so it doesn't remain
              console.log("user has no account")
              await adminSupabase.auth.admin.deleteUser(currentUser.id)
              return NextResponse.redirect(`${origin}/signup?reason=not_registered`)
          }
        } else {
          // Profile exists → check provider mismatch
          const registeredRoles = getRegisteredRoles(currentUser.user_metadata, existingProfile)
          const providers = Array.isArray(existingProfile.providers)
            ? existingProfile.providers
            : [];
          const updatedProviders = providers.includes(provider)
            ? providers
            : [...providers, provider];

          if (updatedProviders.length !== providers.length) {
            const { error: providerUpdateError } = await adminSupabase
              .from("profiles")
              .update({ providers: updatedProviders })
              .eq("id", currentUser.id);

            if (providerUpdateError) {
              console.error("providerUpdateError", providerUpdateError)
              throw new Error("profile providers not updated")
            }
          }

          if (providers.includes("Direct")) {
            
            console.log('Profile exist and not google')
             // Update auth user metadata with admin client
            const { error: updateError } = await adminSupabase.auth.admin.updateUserById(currentUser.id, {
            user_metadata: {
              ...currentUser.user_metadata, // Keep existing metadata
              role: registeredRoles[0] || currentUser.user_metadata.role,
              roles: registeredRoles,
            }
          })
          if (updateError) {
            console.error("updateMetaError", updateError)
            throw new Error("auth user metadata for mismatch... not updated")
          }
          }

          //refresh data
          const { data: refreshedExistingSession, error: refreshError } = await supabase.auth.refreshSession()
      
          if (refreshError) {
            console.error("Failed to refresh session:", refreshError)
          } else {
            //console.log("Session refreshed with new metadata:", refreshedSession.user?.user_metadata)
          }
          currentUser = refreshedExistingSession?.user || currentUser
        }

      const forwardedHost = request.headers.get('x-forwarded-host') 
      const isLocalEnv = process.env.NODE_ENV === 'development'

      const finalRedirect = existingProfile
        ? getPostLoginUrl(currentUser.user_metadata, existingProfile)
        : nextLinkbyRole(role)

      if (isLocalEnv) {
        if(existingProfile){
          return NextResponse.redirect(`${origin}${finalRedirect}`)
        }
        return NextResponse.redirect(`${origin}${next}`)
      } else if (forwardedHost) {
        if(existingProfile){
          return NextResponse.redirect(`https://${forwardedHost}${finalRedirect}`)
        }
        return NextResponse.redirect(`https://${forwardedHost}${next}`)
      } else {
        if(existingProfile){
          return NextResponse.redirect(`${origin}${finalRedirect}`)
        }
        return NextResponse.redirect(`${origin}${next}`)
      }
    }
  }
  } catch (err) {
    console.error(err)
    return NextResponse.redirect(`${requestOrigin}/signup`)
  }
  
  return NextResponse.redirect(`${requestOrigin}/login`)
}
